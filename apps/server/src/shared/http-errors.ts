export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class BadRequestError extends HttpError {
  constructor(message: string) { super(400, message); }
}

export class UnauthorizedError extends HttpError {
  constructor(message = 'Facilitator key required') { super(401, message); }
}

export class NotFoundError extends HttpError {
  constructor(message: string) { super(404, message); }
}

export class ConflictError extends HttpError {
  constructor(message: string) { super(409, message); }
}
