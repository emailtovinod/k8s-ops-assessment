"use strict";
// Shared TypeScript types across all services
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMaturityLevelColor = exports.getMaturityLevelFromPercentage = exports.getMaturityLevelName = void 0;
// Maturity level utilities
const getMaturityLevelName = (level) => {
    const levels = {
        1: 'Initial',
        2: 'Developing',
        3: 'Defined',
        4: 'Managed',
        5: 'Optimizing'
    };
    return levels[level] || 'Unknown';
};
exports.getMaturityLevelName = getMaturityLevelName;
const getMaturityLevelFromPercentage = (percentage) => {
    if (percentage <= 20)
        return 1;
    if (percentage <= 40)
        return 2;
    if (percentage <= 60)
        return 3;
    if (percentage <= 80)
        return 4;
    return 5;
};
exports.getMaturityLevelFromPercentage = getMaturityLevelFromPercentage;
const getMaturityLevelColor = (level) => {
    const colors = {
        1: '#D32F2F', // Red
        2: '#F57C00', // Orange
        3: '#FBC02D', // Yellow
        4: '#388E3C', // Green
        5: '#1976D2' // Blue
    };
    return colors[level] || '#9E9E9E';
};
exports.getMaturityLevelColor = getMaturityLevelColor;
//# sourceMappingURL=index.js.map