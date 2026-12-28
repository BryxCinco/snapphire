import type { Album, Cut, Tone } from "./types.ts";

export const OTHER = "other";

const a = (id: string, name: string, nameTl: string, tone: Tone, cut: Cut, prompts: string[]) =>
  ({ id, name, nameTl, tone, cut, prompts, builtIn: true });

export const BUILT_IN: Album[] = [
  a("people", "People", "Mga tao", "peach", "round", ["a photo of a person", "a portrait of a face", "a selfie", "a group photo of friends", "a close-up photo of a man", "a close-up photo of a woman"]),
  a("places", "Places", "Mga lugar", "amber", "trillion", ["a landscape photo", "a photo of a building or landmark", "a photo of flowers and nature", "an aerial view of land", "a photo of a beach", "a photo of a street", "a satellite photo of a field", "a photo of a room"]),
  a("food", "Food", "Pagkain", "yellow", "oval", ["a photo of food", "a photo of a dish on a plate", "a photo of a drink"]),
  a("animals", "Animals", "Mga hayop", "green", "pear", ["a photo of a cat", "a photo of a dog", "a photo of an animal"]),
  a("payments", "Payments", "Mga bayad", "sapphire", "emerald", ["a screenshot of a mobile payment confirmation", "a screenshot of a money transfer in a banking app"]),
  a("receipts", "Receipts", "Mga resibo", "teal", "baguette", ["a photo of a store receipt", "a printed grocery receipt"]),
  a("tickets", "Tickets", "Mga tiket", "rose", "marquise", ["a boarding pass", "a flight ticket", "an event ticket"]),
  a("codes", "Wi-Fi and QR", "Wi-Fi at QR", "sky", "princess", ["a QR code", "a sign with a wifi password"]),
  a("chats", "Chats", "Mga usapan", "violet", "cushion", ["a screenshot of a chat conversation with message bubbles", "a screenshot of a social media post"]),
  a("documents", "Documents", "Mga dokumento", "slate", "hex", ["a scanned document", "a page of text", "a printed form", "a screenshot of notes"]),
  a("shopping", "Shopping", "Pamimili", "plum", "heart", ["a product photo on a white background", "a screenshot of an online shopping app", "a photo of clothes for sale", "a photo of a shoe", "a photo of a shirt", "a model wearing clothes in an online store", "a photo of a watch or gadget for sale"]),
  a("code", "Code", "Code", "teal", "kite", ["a screenshot of source code in an editor", "a screenshot of a terminal"]),
  a("games", "Games", "Mga laro", "violet", "trillion", ["a screenshot of a video game", "gameplay from a mobile game", "a 2D game map with characters", "a game menu or lobby"]),
  a("memes", "Memes", "Mga meme", "rose", "cushion", ["a funny meme", "a meme template cartoon", "a reaction image", "a cartoon character", "a picture with a funny caption"]),
  a(OTHER, "Other", "Iba pa", "slate", "round", []),
].map((x, order) => ({ ...x, order }));

/** Phrases for an album the person made: its name, plus their hint. */
export function promptsFor(name: string, hint?: string) {
  const n = name.trim().toLowerCase();
  const h = (hint ?? "").split(/[,.\n]/).map((s) => s.trim()).filter(Boolean).slice(0, 6);
  return [`a photo of ${n}`, `a screenshot of ${n}`, ...h.map((s) => `a photo of ${s}`)];
}

/** Words the app can recognise in a picture. They become searchable labels. */
export const SUBJECTS = "cat,dog,bird,fish,horse,insect,sunset,beach,mountain,forest,river,city skyline,street,church,tower,bridge,house,room,garden,flowers,sunflower,tree,sky,rain,night,snow,farm field,car,motorcycle,bicycle,jeepney,bus,train,airplane,boat,person,man,woman,child,baby,crowd,wedding,birthday,concert,sports,basketball,swimming,dancing,rice,noodles,pizza,burger,bread,dessert,cake,ice cream,coffee,fruit,vegetables,meat,seafood,soup,shoes,shirt,dress,bag,watch,jewelry,phone,laptop,furniture,toy,book,makeup,medicine,plant,map,chart,calendar,handwriting,whiteboard,painting,drawing,cartoon,logo,poster,sign,certificate,ID card,money,video game".split(",");
