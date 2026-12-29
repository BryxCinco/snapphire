package com.bryxcinco.photoreader

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ImageDecoder
import android.graphics.Rect
import android.net.Uri
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.Text
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.nio.FloatBuffer
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt

private const val SIDE = 224
private val MEAN = floatArrayOf(0.48145466f, 0.4578275f, 0.40821073f)
private val STD = floatArrayOf(0.26862954f, 0.26130258f, 0.27577711f)

class PhotoReaderModule : Module() {
  private val context: Context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val env by lazy { OrtEnvironment.getEnvironment() }
  private val words by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }
  private val codes by lazy { BarcodeScanning.getClient(BarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).build()) }
  private var session: OrtSession? = null

  override fun definition() = ModuleDefinition {
    Name("PhotoReader")

    AsyncFunction("load") {
      val start = now()
      open()
      now() - start
    }

    AsyncFunction("read") { uri: String ->
      val start = now()
      val photo = decode(Uri.parse(uri))
      val decoded = now()
      val input = InputImage.fromBitmap(photo, 0)
      // Words and the QR code are read in the background while the image model runs.
      val text = words.process(input)
      val code = codes.process(input)
      val vector = look(photo)
      val seen = now()
      val found = Tasks.await(text)
      val qr = Tasks.await(code).firstOrNull()?.rawValue ?: "" // the bridge rejects null inside a map
      val end = now()
      photo.recycle()
      mapOf(
        "vector" to vector.toList(), "text" to rows(found), "qr" to qr,
        "decodeMs" to decoded - start, "imageMs" to seen - decoded, "textMs" to end - decoded, "totalMs" to end - start
      )
    }

    OnDestroy { session?.close(); session = null }
  }

  private fun now() = System.nanoTime() / 1e6

  @Synchronized
  private fun open(): OrtSession = session ?: run {
    // The runtime opens the model by path, so it is unpacked from the app once.
    // The rename comes last, so a file with this name is always complete. Raise the number when the model changes.
    val file = File(context.noBackupFilesDir, "clip-vision-1.onnx")
    if (!file.exists()) {
      val part = File(file.path + ".part")
      context.assets.open("clip-vision.onnx").use { from -> part.outputStream().use { from.copyTo(it) } }
      check(part.renameTo(file)) { "The photo reader could not be saved." }
    }
    val options = OrtSession.SessionOptions().apply {
      setIntraOpNumThreads(min(4, Runtime.getRuntime().availableProcessors()))
      setOptimizationLevel(OrtSession.SessionOptions.OptLevel.ALL_OPT)
    }
    env.createSession(file.path, options).also { session = it }
  }

  /** Opens a photo the right way up, on white, no larger than reading needs. */
  private fun decode(uri: Uri): Bitmap {
    val raw = ImageDecoder.decodeBitmap(ImageDecoder.createSource(context.contentResolver, uri)) { decoder, info, _ ->
      val k = min(1f, min(1600f / info.size.width, 2200f / info.size.height))
      decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
      if (k < 1f) decoder.setTargetSize(max(1, (info.size.width * k).roundToInt()), max(1, (info.size.height * k).roundToInt()))
    }
    // ML Kit refuses pictures under 32 px, so tiny ones get a white margin.
    if (!raw.hasAlpha() && raw.config == Bitmap.Config.ARGB_8888 && raw.width >= 32 && raw.height >= 32) return raw
    val flat = Bitmap.createBitmap(max(32, raw.width), max(32, raw.height), Bitmap.Config.ARGB_8888)
    Canvas(flat).apply { drawColor(Color.WHITE); drawBitmap(raw, 0f, 0f, null) }
    raw.recycle()
    return flat
  }

  /** The middle square, averaged down to 224 px, as the model expects. */
  private fun look(photo: Bitmap): FloatArray {
    val s = min(photo.width, photo.height)
    val px = IntArray(s * s)
    photo.getPixels(px, 0, s, (photo.width - s) / 2, (photo.height - s) / 2, s, s)
    val plane = SIDE * SIDE
    val data = FloatArray(3 * plane)
    val scale = s.toFloat() / SIDE
    // Overlapping triangle filter: smooth when shrinking, bilinear when enlarging.
    val reach = max(1f, scale)
    val spans = Array(SIDE) { i ->
      val mid = (i + 0.5f) * scale
      val from = max(0, (mid - reach).toInt()); val to = min(s - 1, (mid + reach).toInt())
      val w = FloatArray(to - from + 1) { max(0f, 1f - kotlin.math.abs(from + it + 0.5f - mid) / reach) }
      val sum = w.sum()
      from to FloatArray(w.size) { w[it] / sum }
    }
    val mid = FloatArray(s * SIDE * 3)
    for (y in 0 until s) for (x in 0 until SIDE) {
      val (from, w) = spans[x]
      var r = 0f; var g = 0f; var b = 0f
      for (i in w.indices) { val c = px[y * s + from + i]; r += w[i] * (c shr 16 and 255); g += w[i] * (c shr 8 and 255); b += w[i] * (c and 255) }
      val o = (y * SIDE + x) * 3; mid[o] = r; mid[o + 1] = g; mid[o + 2] = b
    }
    for (y in 0 until SIDE) {
      val (from, w) = spans[y]
      for (x in 0 until SIDE) for (c in 0..2) {
        var v = 0f
        for (i in w.indices) v += w[i] * mid[((from + i) * SIDE + x) * 3 + c]
        data[c * plane + y * SIDE + x] = (v / 255f - MEAN[c]) / STD[c]
      }
    }
    val model = open()
    OnnxTensor.createTensor(env, FloatBuffer.wrap(data), longArrayOf(1, 3, SIDE.toLong(), SIDE.toLong())).use { t ->
      model.run(mapOf(model.inputNames.first() to t)).use { out ->
        @Suppress("UNCHECKED_CAST")
        val v = (out.get("image_embeds").get().value as Array<FloatArray>)[0]
        var sum = 0f; for (x in v) sum += x * x
        val l = sqrt(sum)
        return FloatArray(v.size) { v[it] / l }
      }
    }
  }

  /** Joins pieces that sit side by side, so "TOTAL" and its amount stay on one line. */
  private fun rows(text: Text): String {
    val lines = text.textBlocks.flatMap { it.lines }.filter { it.confidence >= 0.4f }.mapNotNull { l -> l.boundingBox?.let { it to l.text } }.sortedBy { it.first.centerY() }
    val rows = mutableListOf<MutableList<Pair<Rect, String>>>()
    for (l in lines) {
      val last = rows.lastOrNull()?.last()?.first
      val shared = if (last == null) 0 else min(last.bottom, l.first.bottom) - max(last.top, l.first.top)
      if (last != null && shared > 0.5 * min(last.height(), l.first.height())) rows.last().add(l) else rows.add(mutableListOf(l))
    }
    return rows.joinToString("\n") { row -> row.sortedBy { it.first.left }.joinToString("  ") { it.second } }
  }
}
