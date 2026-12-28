export type Lang = "en" | "tl";
export type Cut = "round" | "emerald" | "pear" | "marquise" | "trillion" | "cushion" | "hex" | "kite" | "oval" | "princess" | "baguette" | "heart";
export type Tone = "sapphire" | "sky" | "teal" | "green" | "yellow" | "amber" | "peach" | "rose" | "plum" | "violet" | "slate";

export type Album = {
  id: string;
  name: string;
  /** Tagalog name, for built-in albums only. */
  nameTl?: string;
  tone: Tone;
  cut: Cut;
  /** What belongs here, in the person's words. Helps sorting. */
  hint?: string;
  /** Phrases the image model compares each photo with. */
  prompts: string[];
  builtIn: boolean;
  order: number;
};

export type Details = {
  payment?: { provider?: string; amount?: string; currency?: string; reference?: string; recipient?: string; date?: string };
  receipt?: { merchant?: string; total?: string; currency?: string; number?: string; date?: string; items: { name: string; price: string }[] };
  wifi?: { network: string; password?: string; security?: string };
  flight?: { number?: string; from?: string; to?: string; date?: string; time?: string; gate?: string; seat?: string; booking?: string };
  logins?: { user?: string; password: string }[];
  emails?: string[];
  phones?: string[];
  links?: string[];
  qr?: string;
};

export type PhotoStatus = "loose" | "sorting" | "sorted" | "failed";

export type Photo = {
  id: string;
  name: string;
  hash: string;
  width: number;
  height: number;
  size: number;
  addedAt: number;
  status: PhotoStatus;
  albumId: string | null;
  /** The person chose the album, so sorting must never change it. */
  pinned: boolean;
  text: string;
  subjects: string[];
  details: Details;
  vector: Float32Array | null;
  sample?: boolean;
};
