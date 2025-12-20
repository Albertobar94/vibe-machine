import { invoke } from "@tauri-apps/api/tauri";

/**
 * Move a file to a destination folder
 */
export async function moveFile(
  sourcePath: string,
  destination: string,
  removeArtwork = false
): Promise<string> {
  return invoke<string>("move_file", {
    path: sourcePath,
    destination,
    removeArtwork,
  });
}

/**
 * Move a file to the system trash
 */
export async function moveToTrash(path: string): Promise<void> {
  await invoke("move_to_trash", { path });
}

/**
 * Remove artwork from an audio file
 */
export async function removeArtwork(path: string): Promise<void> {
  await invoke("remove_artwork", { path });
}

/**
 * Batch move files to a destination
 */
export async function batchMoveFiles(
  files: Array<{ source: string; destination: string }>,
  removeArtwork = false
): Promise<Array<{ success: boolean; path: string; error?: string }>> {
  return invoke("batch_move_files", { files, removeArtwork });
}

/**
 * Batch move files to trash
 */
export async function batchTrashFiles(
  paths: string[]
): Promise<Array<{ success: boolean; path: string; error?: string }>> {
  return invoke("batch_trash_files", { paths });
}

/**
 * Undo a file move operation
 */
export async function undoMove(
  currentPath: string,
  originalPath: string
): Promise<void> {
  // Move the file back to its original location
  await invoke("move_file", {
    path: currentPath,
    destination: originalPath.substring(0, originalPath.lastIndexOf("/")),
    removeArtwork: false,
  });
}
