import dotenv from "dotenv";
dotenv.config({ override: true });
import express from "express";
const app = express();
app.use("/vendor/three", express.static("node_modules/three"));
app.use(express.static("public"));
const port = process.env.PORT || 3000;
app.listen(port, "0.0.0.0", () =>
  console.log(`Beach Volley XR listening on ${port}`),
);
