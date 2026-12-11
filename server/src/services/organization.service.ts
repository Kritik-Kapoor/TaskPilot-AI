import { prisma } from "../config/db.js";
import { ApiError, getErrorMessage } from "../utils/apiResponse.js";
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/client";

const DEFAULT_ORG = "Taskpilot";
const DEFAULT_ORG_DESCRIPTION =
  "TaskPilot is an AI-powered project and issue management platform that helps teams organize projects, manage tasks and track development progress. It provides a Jira-like workspace with customizable boards, ticket management, assignments, priorities, labels, and comments, along with an AI assistant that understands natural-language requests and can perform actions within the application.";

export const normalizeOrgName = (orgName: string) => orgName.toLowerCase();

export const findConflictingOrganization = (
  orgName: string,
  excludeOrgId: string,
) =>
  prisma.organization.findFirst({
    where: {
      orgName: normalizeOrgName(orgName),
      NOT: { id: excludeOrgId },
    },
    select: { id: true },
  });

export const findOrganizationByName = (orgName: string) =>
  prisma.organization.findUnique({
    where: { orgName: normalizeOrgName(orgName) },
    select: {
      id: true,
      orgName: true,
      ownerId: true,
    },
  });

export async function createOrganizationTransaction(
  isDefaultOrg: boolean = false,
  orgName: string,
  description: string | null,
  userId: string,
): Promise<{
  id: string;
  orgName: string;
}> {
  const resolvedOrgName = normalizeOrgName(isDefaultOrg ? DEFAULT_ORG : orgName);

  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { organizationId: true },
      });

      if (user?.organizationId) {
        throw new ApiError(409, "Already belongs to organization");
      }

      const org = await tx.organization.create({
        data: {
          orgName: resolvedOrgName,
          description: isDefaultOrg
            ? DEFAULT_ORG_DESCRIPTION
            : (description ?? null),
          ownerId: userId,
          createdById: userId,
        },
        select: {
          id: true,
          orgName: true,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          organizationId: org.id,
          organizationRole: "OWNER",
        },
      });

      return org;
    });
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (
      error instanceof PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError(409, "Organization name is already taken");
    }

    throw new ApiError(500, getErrorMessage(error));
  }
}
