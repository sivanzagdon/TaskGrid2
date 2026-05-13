import bcrypt from "bcryptjs";
import { findUserWithPasswordByEmail } from "../users/user.repository.js";
import type { AuthUser } from "../users/user.types.js";
import type { LoginInput } from "./auth.schemas.js";
import { signSessionToken } from "./auth.tokens.js";

export class AuthError extends Error {
  statusCode = 401;

  constructor(message = "Invalid email or password") {
    super(message);
    this.name = "AuthError";
  }
}

export async function login(input: LoginInput): Promise<{
  user: AuthUser;
  token: string;
}> {
  const user = await findUserWithPasswordByEmail(input.email);

  if (!user) {
    throw new AuthError();
  }

  const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);

  if (!passwordMatches) {
    throw new AuthError();
  }

  const { passwordHash: _passwordHash, ...authUser } = user;

  return {
    user: authUser,
    token: signSessionToken({
      sub: user.id,
      role: user.role
    })
  };
}
