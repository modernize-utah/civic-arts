// The people-and-organizations directory, served from the ORM in the shape the portal pages expect.
export { DirectoryError, isDirectoryTable, type DirectoryRequest } from "./directory/shared";
export { runDirectory } from "./directory/tables";
export { ensureDirectoryPerson, loadAccess } from "./directory/access";
export { callDirectoryRpc } from "./directory/rpcs";
