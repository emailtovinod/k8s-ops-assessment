import { z } from 'zod';

export const submitAnswerSchema = z.object({
  questionId: z.string().uuid('Invalid question ID format'),
  selectedOptionId: z.string().uuid('Invalid option ID format'),
});

export const createAssessmentSchema = z.object({
  userId: z.string().uuid('Invalid user ID format').optional(), // Will come from auth token
  organizationId: z.string().uuid('Invalid organization ID format').optional(), // Will come from auth token
});
