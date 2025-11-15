import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import {
  createOrGetAssessment,
  getCurrentQuestion,
  submitAnswer,
  completeAssessment,
  CurrentQuestionResponse,
  Question,
} from '../lib/api';
// TODO: You need to get the auth token from your auth store
// import { useAuth } from '../store/authStore'; 
// import { setAuthToken } from '../lib/api';

// Map API maturity level (1-4) to letters (A-D)
const levelToLetter = (level: number): string => {
  return String.fromCharCode(64 + level); // 1 -> A, 2 -> B, etc.
};

export function AssessmentWizard() {
  const navigate = useNavigate();
  // const { token } = useAuth(); // TODO: Get token from your auth store
  const [assessmentId, setAssessmentId] = useState<string | null>(null);
  const [currentQuestionData, setCurrentQuestionData] = useState<CurrentQuestionResponse | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // --- Data Loading Effect ---
  useEffect(() => {
    // TODO: This should be run *after* you have an auth token
    // setAuthToken(token); // Set the token for the API client
    
    const initializeAssessment = async () => {
      try {
        setLoading(true);
        setError(null);
        // 1. Create or get the assessment
        const assessment = await createOrGetAssessment();
        setAssessmentId(assessment.id);

        // 2. Fetch the current question for this assessment
        const questionData = await getCurrentQuestion(assessment.id);
        setCurrentQuestionData(questionData);
        
        if (questionData.isCompleted) {
          // If already completed, redirect to results
          navigate(`/results/${assessment.id}`);
        }
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to load assessment.');
      } finally {
        setLoading(false);
      }
    };

    initializeAssessment();
    // TODO: Add `token` to dependency array
  }, [navigate]);

  // --- Event Handlers ---

  const handleOptionSelect = (optionId: string) => {
    setSelectedOptionId(optionId);
  };

  const handleNext = async () => {
    if (!assessmentId || !currentQuestionData?.question || !selectedOptionId || submitting) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // 1. Submit the answer
      const result = await submitAnswer(
        assessmentId,
        currentQuestionData.question.id,
        selectedOptionId
      );

      // 2. Update state with the next question
      setCurrentQuestionData((prev) => ({
        ...prev!,
        question: result.nextQuestion,
        progress: result.progress,
        isCompleted: result.isCompleted,
      }));
      
      // 3. Reset selected option
      setSelectedOptionId(null);
      
      // 4. If assessment is now complete, fire completion and navigate
      if (result.isCompleted) {
        await handleComplete();
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit answer.');
    } finally {
      setSubmitting(false);
    }
  };
  
  const handleComplete = async () => {
    if (!assessmentId) return;
    try {
      setLoading(true);
      await completeAssessment(assessmentId);
      navigate(`/results/${assessmentId}`);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to finalize assessment.');
      setLoading(false);
    }
  };

  const handleBack = () => {
    // Note: The API doesn't currently support going "back".
    // This button should be disabled or implement "previous question" logic
    console.warn('"Back" functionality not implemented in API');
  };

  // --- Render Logic ---

  if (loading && !currentQuestionData) {
    return <div className="text-center p-10">Loading Assessment...</div>;
  }
  
  if (error) {
    return <div className="text-center p-10 text-red-500">Error: {error}</div>;
  }
  
  if (!currentQuestionData || !currentQuestionData.question) {
    return <div className="text-center p-10">No questions available or assessment is complete.</div>;
  }

  const { question, progress, totalQuestions } = currentQuestionData;
  const currentStep = (progress / 100) * totalQuestions;
  const progressPercent = Math.round(progress);

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      {/* Progress Header */}
      <div className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-medium text-[rgb(var(--text-secondary))]">
            Question {currentStep} of {totalQuestions}
          </span>
          <span className="text-sm font-medium text-[rgb(var(--brand-light))]">
            {progressPercent}% Complete
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[rgb(var(--surface-tertiary))]">
          <div
            className="h-2 rounded-full bg-gradient-to-r from-[rgb(var(--brand))] to-[rgb(var(--accent))] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Category Badge (This field isn't in the API response, so we'll omit it for now) */}
      {/* <div className="mb-6">
        <span className="inline-block rounded-full bg-[rgb(var(--brand))]/10 px-4 py-1.5 text-sm font-semibold text-[rgb(var(--brand-light))]">
          {question.categoryName} // TODO: Add category name to API
        </span>
      </div> */}

      {/* Question */}
      <Card className="mb-8 p-8">
        <h2 className="text-2xl font-bold text-[rgb(var(--text))]">{question.question_text}</h2>
        <p className="mt-3 text-sm text-[rgb(var(--text-muted))]">
          {question.description || 'Select the option that best describes your current maturity level'}
        </p>
      </Card>

      {/* Options */}
      <div className="space-y-4">
        {question.options
          .sort((a, b) => a.maturity_level - b.maturity_level) // Ensure options are in order
          .map((option) => {
            const isSelected = selectedOptionId === option.id;
            return (
              <button
                key={option.id}
                onClick={() => handleOptionSelect(option.id)}
                className={`w-full rounded-xl border-2 p-6 text-left transition ${
                  isSelected
                    ? 'border-[rgb(var(--brand))] bg-[rgb(var(--brand))]/5'
                    : 'border-[rgb(var(--border))] hover:border-[rgb(var(--border-subtle))] hover:bg-[rgb(var(--surface-secondary))]'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border-2 font-semibold transition ${
                      isSelected
                        ? 'border-[rgb(var(--brand))] bg-[rgb(var(--brand))] text-white'
                        : 'border-[rgb(var(--border-subtle))] text-[rgb(var(--text-muted))]'
                    }`}
                  >
                    {levelToLetter(option.maturity_level)}
                  </div>
                  <div className="flex-1">
                    <h3
                      className={`text-lg font-semibold ${
                        isSelected ? 'text-[rgb(var(--brand-light))]' : 'text-[rgb(var(--text))]'
                      }`}
                    >
                      {option.option_text}
                    </h3>
                    {/* <p className="mt-1 text-sm text-[rgb(var(--text-secondary))]">{option.description}</p> // TODO: Add description to option API */}
                  </div>
                </div>
              </button>
            );
          })}
      </div>

      {/* Navigation */}
      <div className="mt-10 flex items-center justify-between">
        <Button variant="secondary" onClick={handleBack} disabled={true}>
          <ChevronLeftIcon className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button onClick={handleNext} disabled={!selectedOptionId || submitting || loading}>
          {submitting ? 'Saving...' : 'Next'}
          <ChevronRightIcon className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
