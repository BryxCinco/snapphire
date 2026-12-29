# Release builds remove code that looks unused. These parts are only reached by name while the app runs.
# ML Kit creates its registrars from the manifest.
-keep class * implements com.google.firebase.components.ComponentRegistrar { <init>(); }
# ONNX Runtime's native code creates and calls its Java classes.
-keep class ai.onnxruntime.** { *; }
