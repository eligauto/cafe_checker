import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

/** Opts a route out of the session check. Every other route requires one. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
