import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userPreferences, users } from "@/db/schema";
import { jsonError, jsonOk, requireSessionUser, withOriginGuard } from "@/lib/api";
import { sendPasswordChangedEmail } from "@/lib/email";
import { createNotification } from "@/lib/notifications";
import { changePasswordSchema } from "@/lib/validations/auth";
import {
  preferencesSchema,
  profileSchema,
} from "@/lib/validations/profile";

export async function GET(request: Request) {
  try {
    const sessionUser = await requireSessionUser(request);

    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        image: users.image,
        emailVerified: users.emailVerified,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, sessionUser.id))
      .limit(1);

    if (!user) return jsonError("User not found", 404);

    const [prefs] = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, sessionUser.id))
      .limit(1);

    return jsonOk({
      user,
      preferences: prefs ?? {
        currency: "PKR",
        dateFormat: "DD MMM YYYY",
        theme: "system",
        emailNotifications: true,
        pushNotifications: true,
      },
    });
  } catch (error) {
    if (error instanceof Response) return error;
    return jsonError("Failed to load profile", 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const originError = withOriginGuard(request);
    if (originError) return originError;
    const sessionUser = await requireSessionUser(request);
    const body = await request.json();
    const action = body.action as string | undefined;

    if (action === "preferences") {
      const parsed = preferencesSchema.safeParse(body.data);
      if (!parsed.success) {
        return jsonError(parsed.error.issues[0]?.message || "Invalid preferences");
      }

      const [existing] = await db
        .select()
        .from(userPreferences)
        .where(eq(userPreferences.userId, sessionUser.id))
        .limit(1);

      if (existing) {
        await db
          .update(userPreferences)
          .set({ ...parsed.data, updatedAt: new Date() })
          .where(eq(userPreferences.userId, sessionUser.id));
      } else {
        await db.insert(userPreferences).values({
          userId: sessionUser.id,
          ...parsed.data,
        });
      }

      return jsonOk({ message: "Preferences updated" });
    }

    if (action === "password") {
      const parsed = changePasswordSchema.safeParse(body.data);
      if (!parsed.success) {
        return jsonError(parsed.error.issues[0]?.message || "Invalid input");
      }

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, sessionUser.id))
        .limit(1);

      if (!user) return jsonError("User not found", 404);

      const valid = await bcrypt.compare(
        parsed.data.currentPassword,
        user.passwordHash
      );
      if (!valid) return jsonError("Current password is incorrect", 400);

      const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
      await db
        .update(users)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(users.id, user.id));

      await createNotification({
        userId: user.id,
        title: "Password changed",
        message: "Your password was updated from Settings.",
        type: "security",
      });

      try {
        await sendPasswordChangedEmail(user.email, user.name);
      } catch (e) {
        console.error("[profile:password] email", e);
      }

      return jsonOk({ message: "Password updated" });
    }

    if (action === "delete") {
      const { permanentlyDeleteUser } = await import("@/lib/account");
      await permanentlyDeleteUser(sessionUser.id);
      return jsonOk({ message: "Account deleted" });
    }

    // Default: update profile
    const parsed = profileSchema.safeParse(body.data ?? body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message || "Invalid input");
    }

    const email = parsed.data.email.toLowerCase();

    if (email !== sessionUser.email) {
      const [taken] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      if (taken) return jsonError("Email already in use", 409);
    }

    const image =
      typeof body.data?.image === "string" || body.data?.image === null
        ? body.data.image
        : undefined;

    const [updated] = await db
      .update(users)
      .set({
        name: parsed.data.name.trim(),
        email,
        ...(image !== undefined ? { image } : {}),
        updatedAt: new Date(),
        ...(email !== sessionUser.email ? { emailVerified: null } : {}),
      })
      .where(eq(users.id, sessionUser.id))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        image: users.image,
      });

    await createNotification({
      userId: sessionUser.id,
      title: "Profile updated",
      message: "Your profile details were saved.",
      type: "success",
    });

    return jsonOk({ user: updated, message: "Profile updated" });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[profile:PATCH]", error);
    return jsonError("Failed to update profile", 500);
  }
}
