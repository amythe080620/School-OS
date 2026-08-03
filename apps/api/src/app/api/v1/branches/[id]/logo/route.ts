import { requirePermission } from "../../../../../../modules/rbac/guards/require-permission";
import { uploadBranchLogo } from "../../../../../../modules/branch/services/branch-logo-service";
import { getBranch } from "../../../../../../modules/branch/services/branch-service";
import { apiSuccess, apiError, apiInternalError } from "../../../../../../shared/response";

export const POST = requirePermission("branch:update", async (context, request) => {
  try {
    const parts = request.nextUrl.pathname.split("/");
    const id = parts[parts.length - 2] ?? "";

    const branch = await getBranch(id, context.schoolId, context.branchId, context.isSuperAdmin);

    const formData = await request.formData();
    const file = formData.get("logo");
    if (!(file instanceof File)) {
      return apiError("VALIDATION_FAILED", "A file field named 'logo' is required.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await uploadBranchLogo({
      branchId: id,
      schoolId: branch.schoolId,
      actorUserId: context.userId,
      callerSchoolId: context.schoolId,
      callerBranchId: context.branchId,
      callerIsSuperAdmin: context.isSuperAdmin,
      fileName: file.name,
      mimeType: file.type,
      data: buffer,
    });

    if (!result.success) {
      return apiError("VALIDATION_FAILED", result.error.message, { code: result.error.code });
    }
    return apiSuccess({ fileReferenceId: result.fileReferenceId });
  } catch (err) {
    return apiInternalError(err);
  }
});
