export async function createStagingJob(data) {
  return { status: "PENDING", ...data };
}
