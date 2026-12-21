type ErrorKind = 'invalid' | 'unauthorized' | 'forbidden' | 'not_found' | 'conflict';

type DomainError = Error & { isDomainError: true; kind: ErrorKind };

const domainError = (kind: ErrorKind, message: string): DomainError =>
    Object.assign(new Error(message), { name: 'DomainError', isDomainError: true as const, kind });

const isDomainError = (value: unknown): value is DomainError => value instanceof Error && 'isDomainError' in value;

export type { DomainError, ErrorKind };

export { domainError, isDomainError };
