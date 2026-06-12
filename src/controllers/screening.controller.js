import {
  screenParty,
  screenProduct,
  screenTransaction,
  idempotent,
} from "../services/screening.service.js";
import { screeningQueue } from "../jobs/screening.queue.js";
export async function party(req, res, next) {
  try {
    const result = await idempotent(
      req.auth.tenant_id,
      req.body.request_id,
      () => screenParty(req.auth.tenant_id, req.body),
    );
    req.metering = { subject_count: 1, match_count: result.match_count };
    res.json({
      engine_version: "1.0",
      subject_type: "party",
      tenant_id: req.auth.tenant_id,
      overall_decision: result.screening_result,
      party_results: [result],
      product_results: [],
      all_matches: result.matches,
      total_match_count: result.match_count,
    });
  } catch (e) {
    next(e);
  }
}
export async function product(req, res, next) {
  try {
    const result = await idempotent(
      req.auth.tenant_id,
      req.body.request_id,
      () => screenProduct(req.auth.tenant_id, req.body),
    );
    req.metering = { subject_count: 1, match_count: result.match_count };
    res.json({
      engine_version: "1.0",
      subject_type: "product",
      tenant_id: req.auth.tenant_id,
      overall_decision: result.screening_result,
      party_results: [],
      product_results: [result],
      all_matches: result.matches,
      total_match_count: result.match_count,
    });
  } catch (e) {
    next(e);
  }
}
export async function transaction(req, res, next) {
  try {
    const count =
      (req.body.parties?.length || 0) + (req.body.products?.length || 0);
    if (count > 10) {
      const job = await screeningQueue.add(
        "screening",
        {
          tenant_id: req.auth.tenant_id,
          subject_type: "transaction",
          payload: req.body,
        },
        { jobId: req.body.request_id || undefined },
      );
      return res
        .status(202)
        .json({ screening_request_id: job.id, status: "queued" });
    }
    const result = await idempotent(
      req.auth.tenant_id,
      req.body.request_id,
      () => screenTransaction(req.auth.tenant_id, req.body),
    );
    req.metering = {
      subject_count: count,
      match_count: result.total_match_count,
    };
    res.json(result);
  } catch (e) {
    next(e);
  }
}
export async function submitAsync(req, res, next) {
  try {
    const job = await screeningQueue.add(
      "screening",
      {
        tenant_id: req.auth.tenant_id,
        subject_type: req.body.subject_type,
        payload: req.body.payload,
      },
      { jobId: req.body.request_id || undefined },
    );
    res.status(202).json({ screening_request_id: job.id, status: "queued" });
  } catch (e) {
    next(e);
  }
}
export async function getAsync(req, res, next) {
  try {
    const job = await screeningQueue.getJob(req.params.id);
    if (!job)
      return res
        .status(404)
        .json({ error: "NOT_FOUND", message: "Resource does not exist" });
    const state = await job.getState();
    res.json({
      screening_request_id: job.id,
      status: state,
      result: job.returnvalue || null,
      failed_reason: job.failedReason || null,
    });
  } catch (e) {
    next(e);
  }
}
