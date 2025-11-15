import { Request, Response, NextFunction } from 'express';
import '../types/express';
export declare const authMiddleware: (req: Request, res: Response, next: NextFunction) => any;
export declare const adminOnly: (req: Request, res: Response, next: NextFunction) => any;
export declare const optionalAuth: (req: Request, res: Response, next: NextFunction) => any;
//# sourceMappingURL=authMiddleware.d.ts.map