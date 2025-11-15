export interface User {
    id: string;
    email: string;
    name: string;
    organizationId: string;
    role: 'user' | 'admin';
    isActive: boolean;
    emailVerified: boolean;
    createdAt: Date;
    updatedAt: Date;
    lastLoginAt?: Date;
}
export interface Organization {
    id: string;
    name: string;
    slug: string;
    domain?: string;
    industry?: string;
    size?: 'small' | 'medium' | 'large' | 'enterprise';
    country?: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export interface Category {
    id: string;
    name: string;
    slug: string;
    description?: string;
    weight: number;
    displayOrder: number;
    icon?: string;
    color?: string;
    isActive: boolean;
}
export interface Question {
    id: string;
    categoryId: string;
    questionText: string;
    description?: string;
    helpText?: string;
    displayOrder: number;
    isActive: boolean;
    version: number;
    options: QuestionOption[];
}
export interface QuestionOption {
    id: string;
    questionId: string;
    optionText: string;
    maturityLevel: 1 | 2 | 3 | 4;
    score: number;
    description?: string;
    displayOrder: number;
}
export interface Assessment {
    id: string;
    userId: string;
    organizationId: string;
    status: 'draft' | 'submitted' | 'under_review' | 'released' | 'finalized';
    progressPercentage: number;
    startedAt: Date;
    submittedAt?: Date;
    completedAt?: Date;
    lastModifiedAt: Date;
    adminNotes?: string;
}
export interface AssessmentResponse {
    id: string;
    assessmentId: string;
    questionId: string;
    selectedOptionId: string;
    score: number;
    answeredAt: Date;
}
export interface AssessmentScore {
    id: string;
    assessmentId: string;
    categoryId: string;
    totalQuestions: number;
    answeredQuestions: number;
    totalScore: number;
    maxPossibleScore: number;
    weightedScore: number;
    percentage: number;
    maturityLevel: 1 | 2 | 3 | 4 | 5;
}
export interface AssessmentSummary {
    id: string;
    assessmentId: string;
    overallScore: number;
    overallPercentage: number;
    overallMaturityLevel: 1 | 2 | 3 | 4 | 5;
    strengths: string[];
    weaknesses: string[];
    recommendations?: string;
    topCategory?: string;
    bottomCategory?: string;
}
export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}
export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}
export interface JWTPayload {
    userId: string;
    email: string;
    role: 'user' | 'admin';
    organizationId: string;
    iat: number;
    exp: number;
}
export interface RegisterRequest {
    name: string;
    email: string;
    password: string;
    organizationName: string;
    jobTitle?: string;
}
export interface LoginRequest {
    email: string;
    password: string;
}
export interface CreateQuestionRequest {
    categoryId: string;
    questionText: string;
    description?: string;
    helpText?: string;
    displayOrder: number;
    options: {
        optionText: string;
        maturityLevel: 1 | 2 | 3 | 4;
        score: number;
        description?: string;
        displayOrder: number;
    }[];
}
export interface SubmitResponseRequest {
    questionId: string;
    selectedOptionId: string;
}
export declare const getMaturityLevelName: (level: number) => string;
export declare const getMaturityLevelFromPercentage: (percentage: number) => 1 | 2 | 3 | 4 | 5;
export declare const getMaturityLevelColor: (level: number) => string;
//# sourceMappingURL=index.d.ts.map