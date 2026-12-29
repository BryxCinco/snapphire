import { requireNativeModule } from "expo";
export type Read = { vector: number[]; text: string; qr: string; decodeMs: number; imageMs: number; textMs: number; totalMs: number };
/** Looks at one photo and reads its words, all on the phone. */
export default requireNativeModule<{ load(): Promise<number>; read(uri: string): Promise<Read> }>("PhotoReader");
