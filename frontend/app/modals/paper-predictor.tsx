import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, ActivityIndicator, Pressable, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { generatePredictedPaper } from '../../src/services/aiService';
import {
  GlassCard,
  Button,
  Badge,
  PaperClip,
  WashiTape,
  StampBadge,
  BouncyPressable,
} from '../../src/components/ui';
import type { PredictedPaper } from '../../src/types';
import { colors, spacing, typography } from '../../src/constants/theme';
import { showAlert } from '../../src/utils/alert';

export default function PaperPredictorModal() {
  const [subject, setSubject] = useState('Physics');
  const [topic, setTopic] = useState('Wave Optics & Interference');
  const [duration, setDuration] = useState('3 Hours');
  const [maxMarks, setMaxMarks] = useState('70');
  const [blueprint, setBlueprint] = useState('Section A: 5 MCQs (1 mark each)\nSection B: 5 Short Answers (3 marks each)\nSection C: 1 Long Answer (5 marks)');
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; mimeType: string; data: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [paper, setPaper] = useState<PredictedPaper | null>(null);
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});

  const handleUploadMaterial = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const fileName = asset.name;
      const mimeType = asset.mimeType || 'application/pdf';

      if (asset.file) {
        // Web Platform
        const fileObj = asset.file;
        const reader = new FileReader();
        reader.onload = () => {
          const base64Data = (reader.result as string).split(',')[1];
          setUploadedFiles((prev) => [...prev, { name: fileName, mimeType, data: base64Data }]);
          showAlert('Uploaded successfully!', `Buddy indexed "${fileName}" to analyze for question prediction.`);
        };
        reader.readAsDataURL(fileObj);
      } else {
        // Native Platform
        const FileSystem = require('expo-file-system');
        const base64Data = await FileSystem.readAsStringAsync(asset.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        setUploadedFiles((prev) => [...prev, { name: fileName, mimeType, data: base64Data }]);
        showAlert('Uploaded successfully!', `Buddy indexed "${fileName}" to analyze.`);
      }
    } catch (err: any) {
      showAlert('Upload Error', err.message || 'Failed to select PDF document');
    }
  };

  const clearFiles = () => {
    setUploadedFiles([]);
    showAlert('Cleared', 'All study materials removed.');
  };

  const handlePredict = async () => {
    if (!subject.trim() || !topic.trim()) {
      showAlert('Buddy says:', 'Please specify a subject and topic first!');
      return;
    }
    setLoading(true);
    try {
      const marksNum = parseInt(maxMarks, 10) || 100;
      const attachments = uploadedFiles.map((f) => ({ mimeType: f.mimeType, data: f.data }));
      
      const predicted = await generatePredictedPaper(
        subject,
        topic,
        duration,
        marksNum,
        blueprint,
        attachments
      );
      setPaper(predicted);
      setExpandedQuestions({});
      showAlert('Exam Predicted!', 'Buddy analyzed study material and predicted the questions.');
    } catch (err: any) {
      showAlert('Prediction Error', err.message || 'Failed to generate predicted paper');
    } finally {
      setLoading(false);
    }
  };

  const toggleSolution = (key: string) => {
    setExpandedQuestions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const downloadPrintablePDF = () => {
    if (!paper) return;
    
    // Construct printable HTML structure
    let htmlContent = `
      <div style="border: 3px double #333; padding: 25px; margin-bottom: 20px;">
        <h1 style="text-align: center; text-transform: uppercase; margin: 0 0 5px 0; font-family: 'Georgia', serif;">${paper.title}</h1>
        <div style="text-align: center; font-weight: bold; margin-bottom: 15px;">
          Subject: ${paper.subject} | Topic: ${paper.topic}
        </div>
        <table style="width: 100%; border-top: 1px solid #333; border-bottom: 1px solid #333; padding: 5px 0; margin-bottom: 15px; font-weight: bold;">
          <tr>
            <td>Time Allowed: ${paper.timeAllowed}</td>
            <td style="text-align: right;">Maximum Marks: ${paper.totalMarks}</td>
          </tr>
        </table>
        
        <h3 style="margin-top: 20px; font-family: sans-serif;">General Instructions:</h3>
        <ol style="line-height: 1.6; font-size: 14px;">
          ${paper.instructions.map(inst => `<li>${inst}</li>`).join('')}
        </ol>
      </div>
    `;

    paper.sections.forEach((sec) => {
      htmlContent += `
        <div style="margin-top: 30px; page-break-inside: avoid;">
          <h2 style="border-bottom: 2px solid #333; padding-bottom: 5px; font-family: sans-serif; text-transform: uppercase; font-size: 18px;">${sec.title}</h2>
          <p style="font-style: italic; color: #555; margin-bottom: 15px;">${sec.description}</p>
      `;

      sec.questions.forEach((q) => {
        const probText = q.probability ? ` <span style="font-size: 12px; color: #e65100; font-weight: bold; margin-left: 10px;">[🔥 ${q.probability}% Match]</span>` : '';
        const conceptText = q.keyConcept ? `<div style="font-size: 12px; color: #004d40; margin-top: 4px; font-weight: bold;">Concept: ${q.keyConcept}</div>` : '';
        const reasonText = q.predictionReason ? `<div style="font-size: 11px; color: #666; margin-top: 4px; font-style: italic;">Why Predicted: ${q.predictionReason}</div>` : '';
        const repeatedYearsHtml = q.repeatedYears ? `<span style="float: right; color: #1a237e; font-size: 13px; font-weight: bold; margin-right: 15px;">[${q.repeatedYears}]</span>` : '';

        htmlContent += `
          <div style="margin-bottom: 25px; font-size: 15px; line-height: 1.5; page-break-inside: avoid;">
            <div style="font-weight: bold;">
              Question ${q.number}.${probText} <span style="float: right;">[${q.marks} Marks]</span>${repeatedYearsHtml}
            </div>
            ${conceptText}
            <div style="margin-top: 5px; margin-left: 10px;">${q.text}</div>
            ${reasonText}
        `;

        if (q.options && q.options.length > 0) {
          htmlContent += `<ol type="A" style="margin-top: 8px; margin-left: 20px;">`;
          q.options.forEach((opt) => {
            htmlContent += `<li>${opt}</li>`;
          });
          htmlContent += `</ol>`;
        }

        htmlContent += `</div>`;
      });

      htmlContent += `</div>`;
    });

    // Append Multi-Topic Bonus Questions Section
    if (paper.bonusQuestions && paper.bonusQuestions.length > 0) {
      htmlContent += `
        <div style="margin-top: 40px; page-break-inside: avoid; border: 2px dashed #8E24AA; padding: 15px; border-radius: 8px; background-color: #FAF4FC;">
          <h2 style="font-family: sans-serif; text-transform: uppercase; font-size: 18px; color: #4A148C; margin-top: 0;">🎓 High-Reasoning Multi-Topic Bonus Questions</h2>
          <p style="font-style: italic; color: #6A1B9A; font-size: 13px;">These synthesis questions combine multiple subtopics to test your integrated understanding deeply.</p>
      `;

      paper.bonusQuestions.forEach((q) => {
        const bonusRepeatedHtml = q.repeatedYears ? `<span style="float: right; color: #4A148C; font-size: 13px; font-weight: bold; margin-right: 15px;">[${q.repeatedYears}]</span>` : '';
        htmlContent += `
          <div style="margin-bottom: 25px; font-size: 15px; line-height: 1.5; page-break-inside: avoid;">
            <div style="font-weight: bold; color: #4A148C;">
              Bonus Question ${q.number}. <span style="float: right;">[${q.marks} Marks]</span>${bonusRepeatedHtml}
            </div>
            <div style="font-size: 12px; color: #6A1B9A; margin-bottom: 5px; font-weight: bold;">
              Topics Combined: ${q.combinedChapters.join(', ')}
            </div>
            <div style="margin-top: 5px; margin-left: 10px;">${q.text}</div>
            <div style="margin-top: 5px; font-size: 12px; color: #555; font-style: italic;">
              <strong>Pedagogical Intent:</strong> ${q.pedagogyReason}
            </div>
          </div>
        `;
      });

      htmlContent += `</div>`;
    }

    // Append solutions on a new printed page
    htmlContent += `
      <div style="page-break-before: always; border-top: 3px double #333; padding-top: 20px;">
        <h1 style="text-align: center; text-transform: uppercase; font-family: 'Georgia', serif;">Answer Key & Detailed Solutions</h1>
    `;

    paper.sections.forEach((sec) => {
      htmlContent += `
        <h3 style="margin-top: 20px; border-bottom: 1px solid #777; padding-bottom: 5px;">${sec.title} Solutions</h3>
      `;

      sec.questions.forEach((q) => {
        const conceptHeader = q.keyConcept ? `<div style="font-size: 12px; color: #004d40; font-weight: bold;">Concept: ${q.keyConcept}</div>` : '';
        htmlContent += `
          <div style="margin-bottom: 25px; page-break-inside: avoid; font-size: 14px; line-height: 1.5;">
            <div style="font-weight: bold;">Question ${q.number} Solution:</div>
            ${conceptHeader}
            <div style="margin-top: 5px; font-weight: bold; color: #2e7d32;">Answer: ${q.answer}</div>
            <div style="margin-top: 5px; color: #555;"><span style="font-weight: bold; color: #333;">Explanation:</span> ${q.explanation}</div>
          </div>
        `;
      });
    });

    if (paper.bonusQuestions && paper.bonusQuestions.length > 0) {
      htmlContent += `
        <h3 style="margin-top: 30px; border-bottom: 1px solid #777; padding-bottom: 5px; color: #4A148C;">High-Reasoning Multi-Topic Bonus Solutions</h3>
      `;

      paper.bonusQuestions.forEach((q) => {
        htmlContent += `
          <div style="margin-bottom: 25px; page-break-inside: avoid; font-size: 14px; line-height: 1.5;">
            <div style="font-weight: bold; color: #4A148C;">Bonus Question ${q.number} Solution:</div>
            <div style="margin-top: 5px; font-weight: bold; color: #2e7d32;">Answer: ${q.answer}</div>
            <div style="margin-top: 5px; color: #555;"><span style="font-weight: bold; color: #333;">Explanation:</span> ${q.explanation}</div>
          </div>
        `;
      });
    }

    htmlContent += `</div>`;

    if (Platform.OS === 'web') {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>${paper.subject} Predicted Exam Paper</title>
              <style>
                body {
                  font-family: 'Times New Roman', Times, Georgia, serif;
                  padding: 40px;
                  color: #111;
                  line-height: 1.6;
                }
                @media print {
                  body { padding: 0; }
                }
              </style>
            </head>
            <body>
              ${htmlContent}
              <script>
                window.onload = function() {
                  setTimeout(function() {
                    window.print();
                    window.close();
                  }, 500);
                }
              </script>
            </body>
          </html>
        `);
        printWindow.document.close();
      }
    } else {
      showAlert('Web Platform Required', 'PDF download triggers printing view natively in browser. Try running on the Web Client!');
    }
  };

  const isWeb = Platform.OS === 'web';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>AI Paper Predictor</Text>
          <Badge label="High Reasoning Predictions" variant="purple" />
        </View>
        <Button label="Close" variant="ghost" size="sm" onPress={() => router.back()} />
      </View>

      <View style={[styles.mainLayout, isWeb && styles.webLayout]}>
        
        {/* LEFT COLUMN: Configuration and Material upload */}
        <ScrollView style={[styles.column, isWeb && styles.leftColumn]} contentContainerStyle={styles.columnContent} keyboardShouldPersistTaps="handled">
          <Text style={styles.sectionTitle}>1. Upload Materials</Text>
          <Text style={styles.caption}>Upload syllabus guides, class assignments, or chapter notes. The AI parses files to extract topics of highest priority.</Text>
          
          <GlassCard style={styles.card} glow="teal">
            {uploadedFiles.length > 0 ? (
              <View style={styles.fileList}>
                {uploadedFiles.map((file, idx) => (
                  <View key={`${file.name}-${idx}`} style={styles.fileRow}>
                    <Ionicons name="document-text" size={18} color={colors.teal} style={{ marginRight: 8 }} />
                    <Text style={styles.fileName} numberOfLines={1}>{file.name}</Text>
                  </View>
                ))}
                <View style={styles.row}>
                  <Button label="Clear All" variant="dark" size="sm" onPress={clearFiles} style={{ flex: 1 }} />
                  <Button label="Add PDF" variant="outline" size="sm" icon="cloud-upload" onPress={handleUploadMaterial} style={{ flex: 1 }} />
                </View>
              </View>
            ) : (
              <Button label="Upload Study Guide / Note PDFs" variant="outline" icon="cloud-upload" onPress={handleUploadMaterial} />
            )}
          </GlassCard>

          <Text style={styles.sectionTitle}>2. Blueprint Instructions</Text>
          <Text style={styles.caption}>Specify question count, exam pattern details, mark distributions, or highlight critical chapters you want heavily targeted.</Text>
          
          <GlassCard style={styles.card} glow="purple">
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Subject</Text>
                <TextInput style={styles.input} value={subject} onChangeText={setSubject} placeholder="Physics" placeholderTextColor={colors.textMuted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Topic Areas</Text>
                <TextInput style={styles.input} value={topic} onChangeText={setTopic} placeholder="Wave Optics" placeholderTextColor={colors.textMuted} />
              </View>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Duration</Text>
                <TextInput style={styles.input} value={duration} onChangeText={setDuration} placeholder="3 Hours" placeholderTextColor={colors.textMuted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Maximum Marks</Text>
                <TextInput style={styles.input} value={maxMarks} onChangeText={setMaxMarks} placeholder="70" keyboardType="numeric" placeholderTextColor={colors.textMuted} />
              </View>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <Text style={styles.label}>Blueprint / Marking Scheme</Text>
              <Text style={{ fontSize: 11, color: colors.teal, fontWeight: '700' }}>⚡ Quick Presets</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              <Pressable
                onPress={() => {
                  setBlueprint('Section A: 5 MCQs (1 mark each)\nSection B: 5 Short Answers (3 marks each)\nSection C: 1 Long Answer (5 marks)');
                  setMaxMarks('25');
                }}
                style={styles.presetChip}
              >
                <Text style={styles.presetChipText}>3-Tier (25M)</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setBlueprint('Section A: 18 MCQs (1 mark each)\nSection B: 5 Very Short Answers (2 marks each)\nSection C: 6 Short Answers (3 marks each)\nSection D: 4 Long Answers (5 marks each)\nSection E: 3 Case Study Questions (4 marks each)');
                  setMaxMarks('80');
                }}
                style={styles.presetChip}
              >
                <Text style={styles.presetChipText}>CBSE Full (80M)</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setBlueprint('Section A: 10 MCQs (1 mark each)\nSection B: 5 Short Answers (2 marks each)');
                  setMaxMarks('20');
                }}
                style={styles.presetChip}
              >
                <Text style={styles.presetChipText}>Short Test (20M)</Text>
              </Pressable>
            </View>
            <TextInput
              style={styles.textarea}
              value={blueprint}
              onChangeText={setBlueprint}
              multiline
              placeholder="e.g. CBSE pattern: Section A (5 MCQs), Section B (3 short answers)..."
              placeholderTextColor={colors.textMuted}
            />
          </GlassCard>

          <Button
            label="Predict Exam Paper"
            variant="purple"
            icon="sparkles"
            onPress={handlePredict}
            loading={loading}
            style={{ marginTop: spacing.md }}
          />
        </ScrollView>

        {/* RIGHT COLUMN: Live Paper Preview Panel */}
        <View style={[styles.column, isWeb && styles.rightColumn, styles.previewContainer]}>
          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator color={colors.purple} size="large" />
              <Text style={styles.loadingText}>Buddy is analyzing your study materials and predicting questions...</Text>
            </View>
          ) : paper ? (
            <View style={{ flex: 1 }}>
              <View style={styles.previewHeaderRow}>
                <View>
                  <Text style={styles.sectionTitle}>Predicted Exam Sheet</Text>
                  <View style={styles.blueprintSummaryBar}>
                    <Ionicons name="checkmark-done-circle" size={14} color="#10B981" />
                    <Text style={styles.summaryBadgeText}>100% Blueprint Followed</Text>
                    <Text style={styles.summaryDetailText}>
                      • {paper.sections.length} Sections • {paper.sections.reduce((acc, s) => acc + (s.questions?.length || 0), 0)} Questions • {paper.totalMarks} Marks
                    </Text>
                  </View>
                </View>
                <Button label="Download Printable PDF" variant="teal" icon="download-outline" size="sm" onPress={downloadPrintablePDF} />
              </View>
              
              <View style={{ flex: 1, position: 'relative' }}>
                <PaperClip color="gold" position="top-right" size="md" />
                <ScrollView style={styles.paperSheet} contentContainerStyle={styles.sheetContent}>
                  {/* Paper washi tape & header style */}
                  <View style={{ alignItems: 'center', marginBottom: 6 }}>
                    <WashiTape color="cyan" width={110} height={18} tilt={-1} />
                  </View>
                  <View style={styles.sheetHeader}>
                    <Text style={styles.sheetTitle}>{paper.title}</Text>
                    <Text style={styles.sheetSubtitle}>Subject: {paper.subject} | Syllabus: {paper.topic}</Text>
                    <View style={styles.sheetMetaRow}>
                      <Text style={styles.sheetMeta}>Time: {paper.timeAllowed}</Text>
                      <Text style={styles.sheetMeta}>Max Marks: {paper.totalMarks}</Text>
                    </View>
                  </View>

                {/* Instructions */}
                <View style={styles.sheetInstructionsBox}>
                  <Text style={styles.instructionHead}>General Instructions:</Text>
                  {paper.instructions.map((inst, idx) => (
                    <Text key={idx} style={styles.instructionText}>• {inst}</Text>
                  ))}
                </View>

                {/* Question Sections */}
                {paper.sections.map((sec, secIdx) => {
                  const secQuestions = sec.questions || [];
                  const secMarks = secQuestions.reduce((sum, q) => sum + (q.marks || 1), 0);
                  return (
                    <View key={secIdx} style={styles.sheetSection}>
                      <View style={styles.sectionHeaderBanner}>
                        <View style={styles.sectionBadgeTag}>
                          <Text style={styles.sectionBadgeTagText}>{sec.title || `Section ${String.fromCharCode(65 + secIdx)}`}</Text>
                        </View>
                        <Text style={styles.sectionMarksSummary}>[{secQuestions.length} Questions • {secMarks} Marks]</Text>
                      </View>
                      {sec.description ? <Text style={styles.sheetSectionDesc}>{sec.description}</Text> : null}

                    {sec.questions.map((q, qIdx) => {
                      const qKey = `${secIdx}-${qIdx}`;
                      const isExpanded = !!expandedQuestions[qKey];
                      return (
                        <View key={qIdx} style={styles.sheetQuestionItem}>
                          <View style={styles.questionHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', flex: 1 }}>
                              <Text style={styles.questionNo}>Question {q.number}.</Text>
                              {q.probability ? (
                                <View style={styles.probabilityBadge}>
                                  <Text style={styles.probabilityBadgeText}>🔥 {q.probability}% Match</Text>
                                </View>
                              ) : null}
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                              <Text style={styles.questionMarks}>[{q.marks} M]</Text>
                              {q.repeatedYears ? (
                                <Text style={styles.repeatedYearsTag}>[{q.repeatedYears}]</Text>
                              ) : null}
                            </View>
                          </View>
                          
                          {q.keyConcept ? (
                            <View style={styles.conceptTag}>
                              <Text style={styles.conceptTagText}>Concept: {q.keyConcept}</Text>
                            </View>
                          ) : null}
                          
                          <Text style={styles.questionText}>{q.text}</Text>
                          
                          {q.options && q.options.length > 0 ? (
                            <View style={styles.optionsGrid}>
                              {q.options.map((opt, optIdx) => (
                                <Text key={optIdx} style={styles.optionItem}>{String.fromCharCode(65 + optIdx)}. {opt}</Text>
                              ))}
                            </View>
                          ) : null}

                          {q.predictionReason ? (
                            <Text style={styles.predictionReasonText}>
                              💡 <Text style={{ fontWeight: '700' }}>Why Predicted:</Text> {q.predictionReason}
                            </Text>
                          ) : null}

                          {/* Accordion solutions */}
                          <Pressable onPress={() => toggleSolution(qKey)} style={styles.solutionToggle}>
                            <Text style={styles.solutionToggleText}>
                              {isExpanded ? 'Hide Answer & Explanation' : 'Reveal Predicted Answer'}
                            </Text>
                            <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={14} color={colors.purple} />
                          </Pressable>

                          {isExpanded && (
                            <View style={styles.solutionBox}>
                              <Text style={styles.solutionAnswer}><Text style={{ fontWeight: '700' }}>Expected Answer:</Text> {q.answer}</Text>
                              <Text style={styles.solutionExpl}><Text style={{ fontWeight: '700' }}>Reasoning/Explanation:</Text> {q.explanation}</Text>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                );
              })}

                {/* Multi-Topic Bonus Questions */}
                {paper.bonusQuestions && paper.bonusQuestions.length > 0 && (
                  <View style={styles.bonusSection}>
                    <Text style={styles.bonusSectionHeader}>🎓 High-Reasoning Multi-Topic Bonus Questions</Text>
                    <Text style={styles.bonusSectionDesc}>
                      These synthesis questions combine multiple subtopics to test your integrated understanding deeply.
                    </Text>

                    {paper.bonusQuestions.map((q, qIdx) => {
                      const qKey = `bonus-${qIdx}`;
                      const isExpanded = !!expandedQuestions[qKey];
                      return (
                        <View key={qIdx} style={styles.bonusQuestionItem}>
                          <View style={styles.questionHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                              <Text style={styles.questionNo}>Bonus Question {q.number}.</Text>
                              <View style={styles.bonusBadge}>
                                <Text style={styles.bonusBadgeText}>Multi-Topic Synthesis</Text>
                              </View>
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                              <Text style={styles.questionMarks}>[{q.marks} M]</Text>
                              {q.repeatedYears ? (
                                <Text style={styles.bonusRepeatedYearsTag}>[{q.repeatedYears}]</Text>
                              ) : null}
                            </View>
                          </View>
                          
                          <View style={styles.combinedChaptersList}>
                            {q.combinedChapters.map((chap, idx) => (
                              <View key={idx} style={styles.chapterTag}>
                                <Text style={styles.chapterTagText}>{chap}</Text>
                              </View>
                            ))}
                          </View>

                          <Text style={styles.questionText}>{q.text}</Text>

                          {q.pedagogyReason && (
                            <Text style={styles.pedagogyReasonText}>
                              🎯 <Text style={{ fontWeight: '700' }}>Pedagogy Link:</Text> {q.pedagogyReason}
                            </Text>
                          )}

                          <Pressable onPress={() => toggleSolution(qKey)} style={styles.solutionToggle}>
                            <Text style={styles.solutionToggleText}>
                              {isExpanded ? 'Hide Answer & Explanation' : 'Reveal Predicted Answer'}
                            </Text>
                            <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={14} color={colors.purple} />
                          </Pressable>

                          {isExpanded && (
                            <View style={styles.solutionBox}>
                              <Text style={styles.solutionAnswer}><Text style={{ fontWeight: '700' }}>Expected Answer:</Text> {q.answer}</Text>
                              <Text style={styles.solutionExpl}><Text style={{ fontWeight: '700' }}>Reasoning/Explanation:</Text> {q.explanation}</Text>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                )}
              </ScrollView>
              </View>
            </View>
          ) : (
            <View style={styles.center}>
              <Ionicons name="document-text-outline" size={64} color={colors.textMuted} />
              <Text style={styles.placeholderText}>Your predicted exam paper will open here dynamically once you configure options and click "Predict Exam".</Text>
            </View>
          )}
        </View>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { ...typography.h2, color: colors.text },
  mainLayout: { flex: 1, flexDirection: 'column' },
  webLayout: { flexDirection: 'row' },
  column: { flex: 1 },
  leftColumn: {
    maxWidth: 440,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  rightColumn: {
    backgroundColor: colors.bgElevated,
  },
  columnContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  sectionTitle: { ...typography.h3, color: colors.text, marginTop: spacing.md, marginBottom: 4 },
  caption: { fontSize: 12, color: colors.textSecondary, marginBottom: spacing.md, lineHeight: 18 },
  card: { padding: spacing.md, marginBottom: spacing.md, borderRadius: 16 },
  row: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.sm },
  label: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 4 },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    padding: spacing.sm,
    color: colors.text,
    fontSize: 14,
    marginBottom: spacing.xs,
  },
  textarea: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
    color: colors.text,
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: spacing.sm,
  },
  fileList: { gap: 8 },
  fileRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: spacing.sm, borderRadius: 8 },
  fileName: { color: colors.text, fontSize: 13, flex: 1 },
  previewContainer: { flex: 1, justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center', padding: spacing.xxl, flex: 1 },
  placeholderText: { color: colors.textMuted, fontSize: 14, textAlign: 'center', marginTop: spacing.md, lineHeight: 22, maxWidth: 350 },
  loadingText: { color: colors.textSecondary, fontSize: 14, textAlign: 'center', marginTop: spacing.md, lineHeight: 20, maxWidth: 300 },
  previewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  paperSheet: { flex: 1, backgroundColor: '#FFFFFF', margin: spacing.lg, borderRadius: 12, borderWidth: 1, borderColor: '#DDD', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  sheetContent: { padding: spacing.xl },
  sheetHeader: { alignItems: 'center', paddingBottom: spacing.md, borderBottomWidth: 2, borderBottomColor: '#222', marginBottom: spacing.md },
  sheetTitle: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 22, fontWeight: '700', color: '#111', textAlign: 'center', textTransform: 'uppercase' },
  sheetSubtitle: { fontSize: 14, color: '#333', marginTop: 4, fontStyle: 'italic', textAlign: 'center' },
  sheetMetaRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', borderTopWidth: 1, borderTopColor: '#222', paddingTop: 6, marginTop: 10 },
  sheetMeta: { fontWeight: '700', fontSize: 13, color: '#222' },
  sheetInstructionsBox: { borderBottomWidth: 1, borderBottomColor: '#333', paddingBottom: spacing.md, marginBottom: spacing.lg },
  instructionHead: { fontWeight: '700', fontSize: 14, color: '#111', marginBottom: 4 },
  instructionText: { fontSize: 13, color: '#333', lineHeight: 18 },
  sheetSection: { marginBottom: spacing.xl },
  sheetSectionTitle: { fontSize: 15, fontWeight: '800', color: '#111', textTransform: 'uppercase', borderBottomWidth: 1, borderBottomColor: '#555', paddingBottom: 2, marginBottom: 4 },
  sheetSectionDesc: { fontSize: 12, fontStyle: 'italic', color: '#666', marginBottom: spacing.md },
  sheetQuestionItem: { marginBottom: spacing.lg },
  questionHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
  questionNo: { fontWeight: '700', fontSize: 14, color: '#111' },
  questionMarks: { fontWeight: '700', fontSize: 13, color: '#111' },
  questionText: { fontSize: 14, color: '#222', lineHeight: 20, paddingLeft: 8 },
  optionsGrid: { marginTop: 6, paddingLeft: 16, gap: 4 },
  optionItem: { fontSize: 13, color: '#333' },
  solutionToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.sm, paddingLeft: 8 },
  solutionToggleText: { fontSize: 12, fontWeight: '600', color: colors.purple },
  solutionBox: { backgroundColor: '#F3E5F5', padding: spacing.md, borderRadius: 8, marginTop: spacing.sm, marginLeft: 8 },
  solutionAnswer: { fontSize: 13, color: '#2E7D32', fontWeight: '600' },
  solutionExpl: { fontSize: 13, color: '#4A148C', marginTop: 4, lineHeight: 18 },
  probabilityBadge: {
    backgroundColor: '#FFE0B2',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
  probabilityBadgeText: {
    color: '#E65100',
    fontSize: 10,
    fontWeight: '700',
  },
  conceptTag: {
    backgroundColor: '#E0F2F1',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 6,
    alignSelf: 'flex-start',
    marginLeft: 8,
  },
  conceptTagText: {
    color: '#004D40',
    fontSize: 11,
    fontWeight: '600',
  },
  predictionReasonText: {
    fontSize: 12,
    color: '#555',
    fontStyle: 'italic',
    marginTop: 6,
    marginLeft: 8,
    lineHeight: 16,
  },
  bonusSection: {
    marginTop: spacing.xl,
    padding: spacing.md,
    backgroundColor: '#F3E5F5',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#BA68C8',
    borderStyle: 'dashed',
  },
  bonusSectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: '#4A148C',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  bonusSectionDesc: {
    fontSize: 12,
    color: '#6A1B9A',
    fontStyle: 'italic',
    marginBottom: spacing.md,
  },
  bonusQuestionItem: {
    marginBottom: spacing.lg,
    padding: spacing.sm,
  },
  bonusBadge: {
    backgroundColor: '#E1BEE7',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
  bonusBadgeText: {
    color: '#4A148C',
    fontSize: 10,
    fontWeight: '700',
  },
  combinedChaptersList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
    marginBottom: 8,
    marginLeft: 8,
  },
  chapterTag: {
    backgroundColor: '#8E24AA',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  chapterTagText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '600',
  },
  pedagogyReasonText: {
    fontSize: 12,
    color: '#4A148C',
    fontStyle: 'italic',
    marginTop: 6,
    marginLeft: 8,
    lineHeight: 16,
  },
  repeatedYearsTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1A237E',
    marginTop: 2,
  },
  bonusRepeatedYearsTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4A148C',
    marginTop: 2,
  },
  presetChip: {
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    borderColor: 'rgba(6, 182, 212, 0.4)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.teal,
  },
  blueprintSummaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  summaryBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10B981',
  },
  summaryDetailText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  sectionHeaderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderLeftWidth: 4,
    borderLeftColor: colors.purple,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  sectionBadgeTag: {
    flex: 1,
  },
  sectionBadgeTagText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  sectionMarksSummary: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.purple,
    marginLeft: 8,
  },
});
