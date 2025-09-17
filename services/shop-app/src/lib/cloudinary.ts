export function getCloudinaryUrl(url: string, transformations: string): string {
  return url.replace("/upload/", `/upload/${transformations}/`);
}