import variants from '../data/siteImageVariants.json';
export function siteImage(url:string):string {
  return (variants as Record<string,string>)[url] || url;
}
