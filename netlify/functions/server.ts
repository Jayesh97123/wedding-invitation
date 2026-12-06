import "reflect-metadata";
import serverless from "serverless-http";
import app from "../../src/app.js";
import { connectDatabase } from "../../src/config/database.js";

const serverlessHandler = serverless(app);

export const handler: typeof serverlessHandler = async (event, context) => {
  await connectDatabase();
  return serverlessHandler(event, context);
};