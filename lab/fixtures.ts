import sharp from 'sharp'
import type {Photo} from '../src/vision/field'
/** Interior crops omit borders, backing material and unrelated decorative bands. */
export const archives = {
  '1925.685': [420,268,2580,2420],
  '1925.678': [320,200,2120,2140],
  '1952.192': [870,990,905,874],
  '1925.677': [1010,1010,628,680]
}
export type Accession = keyof typeof archives
export async function archivalPhoto(number:Accession):Promise<Photo> {
  const {data,info:{width,height}}=await sharp('lab/fixtures/'+number+'-crop.jpg').toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  return {width,height,data}
}
