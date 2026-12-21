import "dotenv/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { JobsService } from "./jobs/jobs.module";

async function bootstrapWorker() {
  process.env.RUN_WORKERS_IN_API = "true";
  const app = await NestFactory.createApplicationContext(AppModule);
  const jobs = app.get(JobsService);
  console.log(`Standalone pg-boss worker running (healthy=${jobs.isHealthy()})`);
}

bootstrapWorker().catch((err) => {
  console.error(err);
  process.exit(1);
});
