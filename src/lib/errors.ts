export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class UnauthorizedError extends HttpError {
  constructor() {
    super(401, "Unauthorized");
  }
}

export class ForbiddenError extends HttpError {
  constructor(message = "You do not have permission to do that") {
    super(403, message);
  }
}

export class NotFoundError extends HttpError {
  constructor(message = "Not found") {
    super(404, message);
  }
}

export class ConflictError extends HttpError {
  constructor(message = "Conflict", details?: unknown) {
    super(409, message, details);
  }
}

export class ValidationError extends HttpError {
  constructor(message = "Invalid request body", details?: unknown) {
    super(400, message, details);
  }
}

export class PayloadTooLargeError extends HttpError {
  constructor(message = "Payload too large") {
    super(413, message);
  }
}
