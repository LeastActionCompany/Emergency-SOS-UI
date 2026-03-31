import * as models from "../../models/index.js";
import * as auth from "./auth.js";
import { upload } from "./upload.js";

export function attachRequestContext(req, _res, next) {
  req.ctx = {
    ...models,
    ...auth,
    upload,
  };

  next();
}
