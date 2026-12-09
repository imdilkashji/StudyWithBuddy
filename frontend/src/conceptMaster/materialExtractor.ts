import { callGemini, extractJsonObject } from '../ai/geminiClient';
import { MATERIAL_EXTRACTION_PROMPT, QUESTION_ADAPTATION_PROMPT } from '../ai/conceptMasterPrompts';
import type {
  MaterialExtractionResult,
  ConceptMasterQuestion,
} from '../types/conceptMaster';

/**
 * Pipeline to parse uploaded study materials (PDFs/Images) and extract structured educational questions & concepts.
 */
export async function extractContentFromMaterial(
  attachments: { mimeType: string; data: string }[],
  topicContext: string
): Promise<MaterialExtractionResult> {
  const prompt = `${MATERIAL_EXTRACTION_PROMPT}

Target Topic Context: ${topicContext}
Analyze the attached documents/images. Extract key concepts, formulas, and distinct practice questions.`;

  try {
    const text = await callGemini(prompt, {
      temperature: 0.4,
      attachments,
      responseMimeType: 'application/json',
    });

    const parsed = extractJsonObject<MaterialExtractionResult>(text);
    if (parsed && Array.isArray(parsed.sourceQuestions)) {
      return {
        conceptsIdentified: parsed.conceptsIdentified || [topicContext],
        formulasExtracted: parsed.formulasExtracted || [],
        sourceQuestions: parsed.sourceQuestions.map((q, i) => ({
          ...q,
          id: q.id || `src_q_${Date.now()}_${i}`,
          subject: q.subject || 'Academic',
          topic: q.topic || topicContext,
          sourceType: 'source_material',
          hints: q.hints && q.hints.length === 4 ? q.hints : [
            'Think about the core rule for this topic.',
            'Identify which variable to substitute or transform.',
            'Apply the formula step-by-step.',
            'Check boundary conditions or constants.'
          ],
        })),
        adaptedQuestions: parsed.adaptedQuestions || [],
      };
    }
  } catch (err) {
    console.warn('ConceptMaster: Material extraction failed, using fallback.', err);
  }

  return {
    conceptsIdentified: [topicContext],
    formulasExtracted: [],
    sourceQuestions: [],
    adaptedQuestions: [],
  };
}

/**
 * Question Adaptation Pipeline:
 * Takes a difficult source question and builds a progressive ladder of 2-3 prerequisite questions.
 */
export async function adaptSourceQuestionToLadder(
  sourceQuestion: ConceptMasterQuestion
): Promise<ConceptMasterQuestion[]> {
  try {
    const prompt = `${QUESTION_ADAPTATION_PROMPT}

SOURCE QUESTION TO ADAPT:
Text: ${sourceQuestion.text}
Subject: ${sourceQuestion.subject} | Topic: ${sourceQuestion.topic}
Difficulty: Level ${sourceQuestion.difficultyLevel}
Explanation: ${sourceQuestion.explanation}

Generate 2 prerequisite questions (Level 1 Foundation, Level 3 Guided) leading up to this source question.`;

    const text = await callGemini(prompt, {
      temperature: 0.5,
      responseMimeType: 'application/json',
    });

    const parsed = extractJsonObject<{ adaptedLadder: ConceptMasterQuestion[] }>(text);
    if (parsed && Array.isArray(parsed.adaptedLadder)) {
      return parsed.adaptedLadder.map((q, i) => ({
        ...q,
        id: `adapted_${Date.now()}_${i}`,
        subject: sourceQuestion.subject,
        topic: sourceQuestion.topic,
        sourceType: 'adapted_material',
        originalSourceId: sourceQuestion.id,
      }));
    }
  } catch (err) {
    console.warn('ConceptMaster: Question adaptation failed.', err);
  }

  return [];
}
