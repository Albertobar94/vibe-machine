export function truncatePath(path: string, maxLength: number = 40): string {
  if (path.length <= maxLength) return path;

  const parts = path.split("/");
  const filename = parts[parts.length - 1];

  // If just the filename is too long, truncate it
  if (filename.length > maxLength - 5) {
    return "..." + filename.slice(-(maxLength - 3));
  }

  // Otherwise, show start and end
  const endParts = [];
  let remaining = maxLength - 3; // for '...'

  // Add filename and work backwards
  for (let i = parts.length - 1; i >= 0 && remaining > 0; i--) {
    if (parts[i].length + 1 <= remaining) {
      endParts.unshift(parts[i]);
      remaining -= parts[i].length + 1;
    } else {
      break;
    }
  }

  return ".../" + endParts.join("/");
}
