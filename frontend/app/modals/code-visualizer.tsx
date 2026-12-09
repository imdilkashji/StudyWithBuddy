import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
  Modal,
  PanResponder,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCodeVisualizerStore } from '../../src/stores/codeVisualizerStore';
import { CODE_EXAMPLES } from '../../src/data/codeVisualizerExamples';
import {
  VariableInfo,
  TraceEvent,
  CodeExample,
  SubEvaluation,
} from '../../src/types/codeVisualizer';
import { analyzeCodeInputs, AnalyzedInput } from '../../src/utils/inputAnalyzer';
import { showAlert } from '../../src/utils/alert';

export default function CodeVisualizerModal() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 840;

  const {
    language,
    code,
    stdin,
    selectedExampleId,
    currentStep,
    isPlaying,
    playSpeed,
    traceResponse,
    isExecuting,
    isCodeOutdated,
    backendStatus,
    activeTab,
    errorMessage,
    predictionMode,
    selectedVarHistory,
    setLanguage,
    setCode,
    setStdin,
    setActiveTab,
    setPlaySpeed,
    loadExample,
    runTrace,
    stepNext,
    stepPrev,
    jumpToStep,
    resetTrace,
    togglePlay,
    stopPlay,
    checkBackend,
    togglePredictionMode,
    setSelectedVarHistory,
  } = useCodeVisualizerStore();

  const [mobilePane, setMobilePane] = useState<'code' | 'inspect'>('code');
  const [consoleTab, setConsoleTab] = useState<'stdout' | 'stdin' | 'stderr' | 'diagnostics'>('stdout');
  const [stdoutViewMode, setStdoutViewMode] = useState<'transcript' | 'raw'>('transcript');
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [showExamplesModal, setShowExamplesModal] = useState<boolean>(false);
  const [showInputSetupModal, setShowInputSetupModal] = useState<boolean>(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState<boolean>(false);
  const [searchVar, setSearchVar] = useState<string>('');
  const [copiedConsole, setCopiedConsole] = useState<boolean>(false);
  const [liveInputValue, setLiveInputValue] = useState<string>('');
  const [trackWidth, setTrackWidth] = useState<number>(300);

  // Prediction challenge prompt state
  const [predictionPrompt, setPredictionPrompt] = useState<{
    current: TraceEvent;
    next: TraceEvent;
  } | null>(null);
  const [predictionSelectedOption, setPredictionSelectedOption] = useState<string | null>(null);
  const [predictionSubmitted, setPredictionSubmitted] = useState<boolean>(false);

  // Interactive input setup modal state
  const [inputModalTab, setInputModalTab] = useState<'interactive' | 'raw'>('interactive');
  const [modalFieldValues, setModalFieldValues] = useState<Record<number, string>>({});
  const [modalRawStdin, setModalRawStdin] = useState<string>('');

  const codeScrollRef = useRef<ScrollView>(null);
  const liveInputRef = useRef<TextInput>(null);
  const fileInputRef = useRef<any>(null);

  // Check backend health on mount
  useEffect(() => {
    checkBackend();
  }, []);

  // Events list & current event
  const events = traceResponse?.events ?? [];
  const totalSteps = events.length;
  const currentEvent: TraceEvent | null = useMemo(() => {
    if (!events.length) return null;
    const idx = Math.min(currentStep, events.length - 1);
    return events[idx] || null;
  }, [events, currentStep]);

  const activeLineNumber = currentEvent?.line ?? null;
  const isAtStart = currentStep === 0;
  const isAtEnd = totalSteps > 0 && currentStep >= totalSteps - 1;

  // Check if actively awaiting input
  const isAwaitingInput = useMemo(() => {
    return (
      traceResponse?.status === 'awaiting_input' &&
      (totalSteps === 0 || currentStep === totalSteps - 1)
    );
  }, [traceResponse, totalSteps, currentStep]);

  // Split code lines
  const codeLines = useMemo(() => {
    return code.split('\n');
  }, [code]);

  // Code input analysis for auto-fill & interactive modal
  const inputAnalysis: AnalyzedInput = useMemo(() => {
    return analyzeCodeInputs(language, code);
  }, [language, code]);

  // Auto-play timer
  const advanceStep = useCallback(() => {
    if (currentStep >= totalSteps - 1) {
      stopPlay();
      return;
    }

    // Prediction mode check
    if (predictionMode && !predictionPrompt && events[currentStep + 1]) {
      const nextEv = events[currentStep + 1];
      if ((nextEv.changes && nextEv.changes.length > 0) || nextEv.condition) {
        stopPlay();
        setPredictionPrompt({ current: currentEvent!, next: nextEv });
        setPredictionSelectedOption(null);
        setPredictionSubmitted(false);
        return;
      }
    }

    stepNext();
  }, [currentStep, totalSteps, predictionMode, predictionPrompt, events, currentEvent, stopPlay, stepNext]);

  useEffect(() => {
    let timer: any = null;
    if (isPlaying && totalSteps > 0 && currentStep < totalSteps - 1) {
      const intervalMs = Math.max(200, 1000 / playSpeed);
      timer = setInterval(() => {
        advanceStep();
      }, intervalMs);
    } else if (currentStep >= totalSteps - 1) {
      stopPlay();
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying, playSpeed, currentStep, totalSteps, advanceStep, stopPlay]);

  // Global keyboard shortcuts (Space, ArrowLeft, ArrowRight, Home, Escape) on Web
  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const handleKeyDown = (e: any) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (totalSteps > 0) togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        advanceStep();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        stepPrev();
      } else if (e.code === 'Home') {
        e.preventDefault();
        resetTrace();
      } else if (e.code === 'Escape') {
        setSelectedVarHistory(null);
        setPredictionPrompt(null);
        setShowShortcutsModal(false);
        setShowExamplesModal(false);
        setShowInputSetupModal(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, advanceStep, stepPrev, resetTrace, totalSteps, setSelectedVarHistory]);

  // Switch to stdout tab and focus live input when awaiting input
  useEffect(() => {
    if (isAwaitingInput) {
      setConsoleTab('stdout');
      setLiveInputValue('');
      setTimeout(() => {
        liveInputRef.current?.focus();
      }, 80);
    }
  }, [isAwaitingInput, traceResponse?.input_prompt?.line]);

  // Sync modal values whenever opening input setup modal
  useEffect(() => {
    if (showInputSetupModal) {
      const sourceText = stdin && stdin.trim().length > 0 ? stdin : inputAnalysis.suggestedSample;
      setModalRawStdin(sourceText);
      const tokens = sourceText.trim().split(/\s+/).filter(Boolean);
      const map: Record<number, string> = {};
      inputAnalysis.breakdown.forEach((item, idx) => {
        map[item.id] = tokens[idx] !== undefined ? tokens[idx] : item.sampleValue;
      });
      setModalFieldValues(map);
    }
  }, [showInputSetupModal, stdin, inputAnalysis]);

  // Scroll smoothly to active line
  useEffect(() => {
    if (activeLineNumber && activeLineNumber > 0 && codeScrollRef.current) {
      const lineOffset = Math.max(0, (activeLineNumber - 4) * 22);
      codeScrollRef.current.scrollTo({ y: lineOffset, animated: true });
    }
  }, [activeLineNumber]);

  // Stdin tokens accounting
  const stdinTokens = useMemo(() => {
    return stdin.trim().split(/\s+/).filter(Boolean);
  }, [stdin]);

  const consumedTokensCount = traceResponse?.input_tokens_consumed ?? 0;

  // Variables list from current event
  const variablesList: VariableInfo[] = useMemo(() => {
    if (!currentEvent || !currentEvent.variables) return [];
    return Object.values(currentEvent.variables);
  }, [currentEvent]);

  const filteredVariables = useMemo(() => {
    if (!searchVar.trim()) return variablesList;
    return variablesList.filter((v) =>
      v.name.toLowerCase().includes(searchVar.toLowerCase())
    );
  }, [variablesList, searchVar]);

  // Active loop cell index coordinates (i, j, r, c)
  const currentLoopIndices = useMemo(() => {
    if (!currentEvent || !currentEvent.variables) return { row: -1, col: -1 };
    let row = -1;
    let col = -1;

    for (const key of ['i', 'r', 'row']) {
      if (currentEvent.variables[key] && currentEvent.variables[key].is_initialized) {
        const parsed = parseInt(currentEvent.variables[key].value, 10);
        if (!isNaN(parsed)) row = parsed;
      }
    }

    for (const key of ['j', 'c', 'col']) {
      if (currentEvent.variables[key] && currentEvent.variables[key].is_initialized) {
        const parsed = parseInt(currentEvent.variables[key].value, 10);
        if (!isNaN(parsed)) col = parsed;
      }
    }

    return { row, col };
  }, [currentEvent]);

  // Parse arrays or matrices for grid view
  const parsedMatrices = useMemo(() => {
    if (!currentEvent || !currentEvent.variables) return [];
    const results: Array<{
      name: string;
      type: string;
      is2D: boolean;
      rows?: string[][];
      items?: string[];
    }> = [];

    for (const [name, info] of Object.entries(currentEvent.variables)) {
      const val = (info.value || '').trim();
      // 2D Array format: {{1, 2}, {3, 4}} or [[1, 2], [3, 4]]
      if ((val.startsWith('{{') && val.endsWith('}}')) || (val.startsWith('[[') && val.endsWith(']]'))) {
        try {
          const inner = val.slice(2, -2).trim();
          const rowStrings = inner.split(/\}\s*,\s*\{|\]\s*,\s*\[/);
          const rows = rowStrings.map((r) =>
            r
              .replace(/[{}[\]]/g, '')
              .split(',')
              .map((c) => c.trim())
              .filter(Boolean)
          );
          if (rows.length > 0 && rows[0].length > 0) {
            results.push({ name, type: info.type, is2D: true, rows });
            continue;
          }
        } catch {
          // parse fallback
        }
      }

      // 1D Array format: {10, 20, 30} or [10, 20, 30]
      if (
        (val.startsWith('{') && val.endsWith('}') && !val.includes('{{')) ||
        (val.startsWith('[') && val.endsWith(']') && !val.includes('[['))
      ) {
        try {
          const items = val
            .slice(1, -1)
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean);
          if (items.length > 1) {
            results.push({ name, type: info.type, is2D: false, items });
          }
        } catch {
          // parse fallback
        }
      }
    }
    return results;
  }, [currentEvent]);

  // Extract loop events for Loop Explorer tab
  const loopIterations = useMemo(() => {
    const loopEvents = events.filter(
      (ev) =>
        (ev.condition !== null &&
          ev.condition !== undefined &&
          (ev.condition.expression.includes('>') || ev.condition.expression.includes('<'))) ||
        (ev.explanation || '').toLowerCase().includes('loop')
    );

    let iterCount = 0;
    return loopEvents.map((ev) => {
      const isExit = ev.condition ? !ev.condition.evaluated_truth : false;
      if (!isExit) iterCount += 1;
      return {
        step: ev.step,
        line: ev.line,
        label: isExit ? 'Exit Check' : `Iteration ${iterCount}`,
        isExit,
        condition: ev.condition,
        isCurrent: ev.step === currentStep,
        variables: ev.variables,
      };
    });
  }, [events, currentStep]);

  // Control flow graph nodes
  const flowNodes = useMemo(() => {
    return [
      { id: 'start', label: 'Program Entry', line: 1 },
      { id: 'input', label: 'Read Input (scanf / input)', line: 5 },
      { id: 'loop_head', label: 'Loop Condition (while / for)', line: 8 },
      { id: 'loop_body', label: 'Loop Statements', line: 9 },
      { id: 'branch', label: 'Decision Branch (if / else)', line: 12 },
      { id: 'output', label: 'Print Output (printf / print)', line: 14 },
      { id: 'exit', label: 'Program Termination', line: 16 },
    ];
  }, []);

  const activeFlowNodeId = useMemo(() => {
    if (!activeLineNumber || activeLineNumber <= 3) return 'start';
    if (activeLineNumber <= 6) return 'input';
    if (activeLineNumber === 7 || activeLineNumber === 8) return 'loop_head';
    if (activeLineNumber >= 9 && activeLineNumber <= 11) return 'loop_body';
    if (activeLineNumber === 12) return 'branch';
    if (activeLineNumber >= 13 && activeLineNumber <= 15) return 'output';
    return 'exit';
  }, [activeLineNumber]);

  // Variable history entries for selected variable
  const variableHistoryEntries = useMemo(() => {
    if (!selectedVarHistory || events.length === 0) return [];
    const entries: Array<{
      step: number;
      line: number;
      value: string;
      previousValue: string | null;
      changeType: string;
      isCurrent: boolean;
    }> = [];

    let lastVal: string | null = null;
    events.forEach((ev) => {
      if (ev.variables && ev.variables[selectedVarHistory]) {
        const v = ev.variables[selectedVarHistory];
        if (v.value !== lastVal) {
          entries.push({
            step: ev.step,
            line: ev.line,
            value: v.value,
            previousValue: lastVal,
            changeType: lastVal === null ? 'initialization' : 'update',
            isCurrent: ev.step === currentStep,
          });
          lastVal = v.value;
        }
      }
    });
    return entries;
  }, [selectedVarHistory, events, currentStep]);

  // Prediction Challenge Setup
  const predictionDetails = useMemo(() => {
    if (!predictionPrompt) return null;
    const change = predictionPrompt.next.changes?.[0];
    const condition = predictionPrompt.next.condition;

    let question = 'What will happen when this line executes?';
    let correctAnswer = '0';
    let options: string[] = [];

    if (condition) {
      question = `Will condition '${condition.expression}' evaluate to True or False?`;
      correctAnswer = condition.evaluated_truth ? 'True' : 'False';
      options = ['True', 'False'];
    } else if (change) {
      question = `What value will '${change.name}' contain after this statement executes?`;
      correctAnswer = change.new_value;
      const num = parseInt(correctAnswer, 10);
      if (!isNaN(num)) {
        options = [
          correctAnswer,
          String(num * 10),
          String(Math.max(0, num - 1)),
          String(num + 10),
        ].sort(() => 0.5 - Math.random());
      } else {
        options = [correctAnswer, '0', 'null', 'undefined'];
      }
    }

    return { question, correctAnswer, options };
  }, [predictionPrompt]);

  // Native touch scrubber pan responder
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => totalSteps > 1,
        onMoveShouldSetPanResponder: () => totalSteps > 1,
        onPanResponderGrant: (evt) => {
          if (totalSteps <= 1 || trackWidth <= 0) return;
          const x = evt.nativeEvent.locationX;
          const ratio = Math.max(0, Math.min(1, x / trackWidth));
          const step = Math.round(ratio * (totalSteps - 1));
          jumpToStep(step);
        },
        onPanResponderMove: (evt) => {
          if (totalSteps <= 1 || trackWidth <= 0) return;
          const x = evt.nativeEvent.locationX;
          const ratio = Math.max(0, Math.min(1, x / trackWidth));
          const step = Math.round(ratio * (totalSteps - 1));
          jumpToStep(step);
        },
      }),
    [totalSteps, trackWidth, jumpToStep]
  );

  // File upload handler on web
  const handleFileUpload = (e: any) => {
    const file = e.target?.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'c' && ext !== 'py') {
      showAlert('Unsupported File', 'Please upload a .c or .py source file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      if (content !== undefined) {
        setCode(content);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Submit live input from inline terminal
  const handleLiveInputSubmit = () => {
    const trimmed = liveInputValue.trim();
    if (!trimmed) return;
    const nextStdin = stdin.trim() ? `${stdin.trim()} ${trimmed}` : trimmed;
    setLiveInputValue('');
    runTrace(nextStdin, true);
  };

  // Auto-fill remaining inputs
  const handleAutoFillRemaining = () => {
    const tokens = stdin.trim().split(/\s+/).filter(Boolean);
    const needed = Math.max(1, (inputAnalysis.expectedCount || 8) - tokens.length);
    const extra: string[] = [];
    for (let i = 1; i <= needed; i++) {
      extra.push(String(tokens.length + i));
    }
    const nextStdin = (stdin.trim() ? `${stdin.trim()} ` : '') + extra.join(' ');
    runTrace(nextStdin, true);
  };

  // Apply modal input changes
  const handleApplyInputModal = () => {
    let finalVal = modalRawStdin.trim();
    if (inputModalTab === 'interactive' && inputAnalysis.breakdown.length > 0) {
      const ordered = inputAnalysis.breakdown.map(
        (item) => (modalFieldValues[item.id] || item.sampleValue).trim()
      );
      finalVal = ordered.join(' ');
    }
    if (!finalVal) {
      finalVal = inputAnalysis.suggestedSample;
    }
    setShowInputSetupModal(false);
    runTrace(finalVal, false);
  };

  // Copy console text
  const handleCopyConsole = () => {
    const textToCopy =
      consoleTab === 'stdout'
        ? currentEvent?.accumulated_stdout || traceResponse?.stdout || ''
        : consoleTab === 'stderr'
        ? traceResponse?.stderr || ''
        : stdin;

    if (Platform.OS === 'web' && (navigator as any)?.clipboard) {
      (navigator as any).clipboard.writeText(textToCopy);
      setCopiedConsole(true);
      setTimeout(() => setCopiedConsole(false), 2000);
    } else {
      showAlert('Copied to Clipboard', textToCopy.slice(0, 100));
    }
  };

  // Current example
  const currentExample = useMemo(() => {
    return CODE_EXAMPLES.find((e) => e.id === selectedExampleId) || CODE_EXAMPLES[0];
  }, [selectedExampleId]);

  return (
    <SafeAreaView style={styles.fullscreenSafe} edges={['top', 'bottom']}>
      {/* 1. TOP HEADER (Brand, Language, Examples, Status, Prediction Mode, Run, Shortcuts) */}
      <View style={styles.topHeader}>
        <View style={styles.headerLeft}>
          {/* Brand Mark */}
          <View style={styles.brandIconBox}>
            <Ionicons name="code-slash" size={17} color="#FFFFFF" />
          </View>
          <View>
            <View style={styles.brandTitleRow}>
              <Text style={styles.brandTitleText}>FLUX</Text>
              <View style={styles.traceWiseBadge}>
                <Text style={styles.traceWiseBadgeText}>TraceWise</Text>
              </View>
            </View>
            <Text style={styles.brandTagline}>Visual Code Execution Engine</Text>
          </View>

          <View style={styles.headerDivider} />

          {/* Language Toggle Pills */}
          <View style={styles.langPillContainer}>
            <Pressable
              onPress={() => setLanguage('c')}
              style={[styles.langPillBtn, language === 'c' && styles.langPillActive]}
            >
              <Text style={[styles.langPillText, language === 'c' && styles.langPillTextActive]}>
                C (C11)
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setLanguage('python')}
              style={[styles.langPillBtn, language === 'python' && styles.langPillActive]}
            >
              <Text style={[styles.langPillText, language === 'python' && styles.langPillTextActive]}>
                Python 3.13
              </Text>
            </Pressable>
          </View>

          {/* Example Selector Dropdown Button */}
          <Pressable
            onPress={() => setShowExamplesModal(true)}
            style={styles.exampleDropdownBtn}
          >
            <Ionicons name="folder-open-outline" size={13} color="#06b6d4" />
            <Text style={styles.exampleDropdownText} numberOfLines={1}>
              {currentExample?.title || 'Load an Example...'}
            </Text>
            <Ionicons name="chevron-down" size={11} color="#94a3b8" />
          </Pressable>
        </View>

        {/* Center: Execution Status Badge */}
        <View style={styles.headerCenter}>
          {Boolean(isExecuting) ? (
            <View style={[styles.statusBadge, styles.statusExecuting]}>
              <ActivityIndicator size="small" color="#06b6d4" style={{ marginRight: 4 }} />
              <Text style={styles.statusExecutingText}>Executing in Sandbox...</Text>
            </View>
          ) : Boolean(isAwaitingInput) ? (
            <View style={[styles.statusBadge, styles.statusAwaitingInput]}>
              <View style={styles.statusDotAmberPulse} />
              <Text style={styles.statusAwaitingInputText}>Waiting for Input...</Text>
            </View>
          ) : traceResponse?.status === 'completed' ? (
            <View style={[styles.statusBadge, styles.statusVerified]}>
              <Ionicons name="checkmark-circle" size={13} color="#10b981" />
              <Text style={styles.statusVerifiedText}>Trace Verified ({totalSteps} steps)</Text>
            </View>
          ) : traceResponse?.status === 'failed' ? (
            <View style={[styles.statusBadge, styles.statusFailed]}>
              <Ionicons name="alert-circle" size={13} color="#f43f5e" />
              <Text style={styles.statusFailedText}>Execution Failed</Text>
            </View>
          ) : (
            <View style={[styles.statusBadge, styles.statusReady]}>
              <View style={styles.statusDotReady} />
              <Text style={styles.statusReadyText}>
                {backendStatus === 'healthy' ? 'GCC/Py Sandbox Active' : 'Ready to Trace'}
              </Text>
            </View>
          )}
        </View>

        {/* Header Right Actions: Prediction Mode, Run/Trace, Shortcuts, Close */}
        <View style={styles.headerRight}>
          {/* Prediction Mode Toggle */}
          <Pressable
            onPress={togglePredictionMode}
            style={[
              styles.predictionModeBtn,
              predictionMode && styles.predictionModeBtnActive,
            ]}
          >
            <Ionicons
              name="sparkles"
              size={13}
              color={predictionMode ? '#c084fc' : '#a855f7'}
            />
            <Text
              style={[
                styles.predictionModeText,
                predictionMode && styles.predictionModeTextActive,
              ]}
            >
              Prediction Mode
            </Text>
            <View
              style={[
                styles.predictionPill,
                predictionMode ? styles.predictionPillOn : styles.predictionPillOff,
              ]}
            >
              <Text
                style={[
                  styles.predictionPillText,
                  predictionMode ? { color: '#c084fc' } : { color: '#64748b' },
                ]}
              >
                {predictionMode ? 'ON' : 'OFF'}
              </Text>
            </View>
          </Pressable>

          {/* Primary Gradient Run Button */}
          <Pressable
            onPress={() => runTrace()}
            disabled={isExecuting}
            style={[styles.runTraceBtn, isExecuting && { opacity: 0.6 }]}
          >
            <Ionicons name="play" size={13} color="#000" />
            <Text style={styles.runTraceBtnText}>
              {isExecuting ? 'Tracing...' : 'Visualize Execution'}
            </Text>
          </Pressable>

          {/* Shortcuts Button */}
          <Pressable
            onPress={() => setShowShortcutsModal(true)}
            style={styles.iconActionBtn}
          >
            <Ionicons name="keypad-outline" size={16} color="#94a3b8" />
          </Pressable>

          {/* Close Modal Button */}
          <Pressable onPress={() => router.back()} style={styles.closeBtn}>
            <Ionicons name="close" size={19} color="#94a3b8" />
          </Pressable>
        </View>
      </View>

      {/* MOBILE PANE SWITCHER (For Narrow Screens) */}
      {!isDesktop ? (
        <View style={styles.mobileSwitcher}>
          <Pressable
            onPress={() => setMobilePane('code')}
            style={[styles.mobileSwitchBtn, mobilePane === 'code' && styles.mobileSwitchActive]}
          >
            <Ionicons name="code" size={13} color={mobilePane === 'code' ? '#06b6d4' : '#94a3b8'} />
            <Text style={[styles.mobileSwitchText, mobilePane === 'code' && { color: '#06b6d4', fontWeight: '700' }]}>
              Source Code
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMobilePane('inspect')}
            style={[styles.mobileSwitchBtn, mobilePane === 'inspect' && styles.mobileSwitchActive]}
          >
            <Ionicons name="layers" size={13} color={mobilePane === 'inspect' ? '#06b6d4' : '#94a3b8'} />
            <Text style={[styles.mobileSwitchText, mobilePane === 'inspect' && { color: '#06b6d4', fontWeight: '700' }]}>
              Inspectors & Console
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* 2. MAIN WORKSPACE: 2-COLUMN SPLIT GRID */}
      <View style={styles.workspaceBody}>
        {/* LEFT COLUMN: CODE EDITOR & STDIN (58% width on desktop) */}
        {Boolean(isDesktop || mobilePane === 'code') ? (
          <View style={[styles.leftColumn, isDesktop && { width: '58%' }]}>
            {/* Editor Sub-Header Toolbar */}
            <View style={styles.paneToolbar}>
              <View style={styles.paneToolbarLeft}>
                <Ionicons name="document-text-outline" size={14} color="#06b6d4" />
                <Text style={styles.paneToolbarTitle}>Source Code</Text>
                {Boolean(activeLineNumber) ? (
                  <View
                    style={[
                      styles.activeLineTag,
                      isAwaitingInput && styles.inputWaitLineTag,
                    ]}
                  >
                    <Text
                      style={[
                        styles.activeLineTagText,
                        isAwaitingInput && { color: '#f59e0b' },
                      ]}
                    >
                      {isAwaitingInput
                        ? `Line ${activeLineNumber} (Input)`
                        : `Line ${activeLineNumber}`}
                    </Text>
                  </View>
                ) : null}
                {Boolean(isCodeOutdated) ? (
                  <View style={styles.editedTag}>
                    <Ionicons name="alert-circle" size={11} color="#f59e0b" />
                    <Text style={styles.editedTagText}>Edited (Re-run to trace)</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.paneToolbarRight}>
                {Platform.OS === 'web' ? (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".c,.py"
                      style={{ display: 'none' }}
                      onChange={handleFileUpload}
                    />
                    <Pressable
                      onPress={() => fileInputRef.current?.click()}
                      style={styles.uploadFileBtn}
                    >
                      <Ionicons name="cloud-upload-outline" size={12} color="#94a3b8" />
                      <Text style={styles.uploadFileText}>Upload File</Text>
                    </Pressable>
                  </>
                ) : null}

                <Pressable
                  onPress={() => setIsEditMode(!isEditMode)}
                  style={styles.toggleEditModeBtn}
                >
                  <Ionicons
                    name={isEditMode ? 'eye-outline' : 'create-outline'}
                    size={12}
                    color="#94a3b8"
                  />
                  <Text style={styles.toggleEditModeText}>
                    {isEditMode ? 'Step View' : 'Edit Code'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Code Viewer / Editor Area */}
            <View style={styles.editorContainer}>
              {Boolean(isEditMode) ? (
                <TextInput
                  style={styles.codeTextarea}
                  value={code}
                  onChangeText={setCode}
                  multiline
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="Paste or write C / Python code..."
                  placeholderTextColor="#475569"
                />
              ) : (
                <ScrollView
                  ref={codeScrollRef}
                  style={styles.codeGutterScrollView}
                  contentContainerStyle={styles.codeScrollContent}
                  nestedScrollEnabled
                >
                  {codeLines.map((lineStr, idx) => {
                    const lineNum = idx + 1;
                    const isActive = lineNum === activeLineNumber;

                    return (
                      <View
                        key={idx}
                        style={[
                          styles.codeLineRow,
                          isActive && styles.activeLineRowHighlight,
                          isActive && isAwaitingInput && styles.inputLineRowHighlight,
                        ]}
                      >
                        <Text
                          style={[
                            styles.lineGutterNumber,
                            isActive && { color: isAwaitingInput ? '#f59e0b' : '#06b6d4', fontWeight: '700' },
                          ]}
                        >
                          {String(lineNum).padStart(2, '0')}
                        </Text>

                        <Text
                          style={[
                            styles.codeContentText,
                            isActive && { color: '#FFFFFF', fontWeight: '700' },
                          ]}
                        >
                          {lineStr || ' '}
                        </Text>

                        {Boolean(isActive) ? (
                          <View style={styles.activeLineIndicatorGlyph}>
                            <Ionicons
                              name={isAwaitingInput ? 'return-down-back' : 'arrow-back'}
                              size={11}
                              color={isAwaitingInput ? '#f59e0b' : '#06b6d4'}
                            />
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </ScrollView>
              )}
            </View>

            {/* Program Input Panel (stdin) */}
            <View style={styles.stdinContainer}>
              <View style={styles.stdinHeaderRow}>
                <View style={styles.stdinTitleRow}>
                  <Ionicons name="terminal-outline" size={13} color="#06b6d4" />
                  <Text style={styles.stdinTitleText}>Standard Input (stdin)</Text>
                  {Boolean(inputAnalysis.hasInput && !stdin.trim()) ? (
                    <View style={styles.inputRequiredPill}>
                      <Text style={styles.inputRequiredText}>Input required</Text>
                    </View>
                  ) : null}
                </View>

                {/* Right Stdin Action Buttons: Auto-Fill & Interactive Setup */}
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {Boolean(inputAnalysis.hasInput) ? (
                    <Pressable
                      onPress={() => {
                        setStdin(inputAnalysis.suggestedSample);
                        runTrace(inputAnalysis.suggestedSample, false);
                      }}
                      style={styles.autoFillSampleBtn}
                    >
                      <Ionicons name="sparkles" size={11} color="#06b6d4" />
                      <Text style={styles.autoFillSampleText}>Auto-Fill Samples</Text>
                    </Pressable>
                  ) : null}

                  {Boolean(inputAnalysis.hasInput) ? (
                    <Pressable
                      onPress={() => setShowInputSetupModal(true)}
                      style={styles.interactiveSetupBtn}
                    >
                      <Ionicons name="options-outline" size={11} color="#94a3b8" />
                      <Text style={styles.interactiveSetupText}>Interactive Setup</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>

              <TextInput
                style={styles.stdinInputArea}
                value={stdin}
                onChangeText={setStdin}
                placeholder={
                  inputAnalysis.hasInput
                    ? `Enter space-separated or line-separated inputs (e.g. ${inputAnalysis.suggestedSample.slice(0, 30)}...)...`
                    : 'Enter input values here...'
                }
                placeholderTextColor="#475569"
                multiline={false}
              />
            </View>
          </View>
        ) : null}

        {/* RIGHT COLUMN: TABBED INSPECTORS & CONSOLE (42% width on desktop) */}
        {Boolean(isDesktop || mobilePane === 'inspect') ? (
          <View style={[styles.rightColumn, isDesktop && { width: '42%' }]}>
            {/* Tab Navigation Toolbar (Variables, Expressions, Loops, Flow Graph, Explanation, Stack) */}
            <View style={styles.inspectorTabsHeader}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
                <Pressable
                  onPress={() => setActiveTab('inspector')}
                  style={[styles.inspectTabBtn, activeTab === 'inspector' && styles.inspectTabActive]}
                >
                  <Text style={[styles.inspectTabText, activeTab === 'inspector' && styles.inspectTabTextActive]}>
                    Variables ({variablesList.length})
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setActiveTab('expression')}
                  style={[styles.inspectTabBtn, activeTab === 'expression' && styles.inspectTabActive]}
                >
                  <Text style={[styles.inspectTabText, activeTab === 'expression' && styles.inspectTabTextActive]}>
                    Expressions
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setActiveTab('loop')}
                  style={[styles.inspectTabBtn, activeTab === 'loop' && styles.inspectTabActive]}
                >
                  <Text style={[styles.inspectTabText, activeTab === 'loop' && styles.inspectTabTextActive]}>
                    Loops ({loopIterations.filter((it) => !it.isExit).length})
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setActiveTab('flow')}
                  style={[styles.inspectTabBtn, activeTab === 'flow' && styles.inspectTabActive]}
                >
                  <Text style={[styles.inspectTabText, activeTab === 'flow' && styles.inspectTabTextActive]}>
                    Flow Graph
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setActiveTab('explanation')}
                  style={[styles.inspectTabBtn, activeTab === 'explanation' && styles.inspectTabActive]}
                >
                  <Text style={[styles.inspectTabText, activeTab === 'explanation' && styles.inspectTabTextActive]}>
                    Explanation
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setActiveTab('stack')}
                  style={[styles.inspectTabBtn, activeTab === 'stack' && styles.inspectTabActive]}
                >
                  <Text style={[styles.inspectTabText, activeTab === 'stack' && styles.inspectTabTextActive]}>
                    Call Stack ({currentEvent?.call_stack?.length || 1})
                  </Text>
                </Pressable>
              </ScrollView>
            </View>

            {/* TAB CONTENT VIEWPORT */}
            <View style={styles.inspectorViewport}>
              {/* TAB 1: VARIABLES INSPECTOR */}
              {Boolean(activeTab === 'inspector') ? (
                <View style={styles.tabContentFull}>
                  <View style={styles.variablesSubheader}>
                    <View style={styles.searchVarBox}>
                      <Ionicons name="search" size={12} color="#64748b" />
                      <TextInput
                        style={styles.searchVarInput}
                        placeholder="Search variables..."
                        placeholderTextColor="#475569"
                        value={searchVar}
                        onChangeText={setSearchVar}
                      />
                    </View>
                    <Text style={styles.varCountBadgeText}>{filteredVariables.length} in scope</Text>
                  </View>

                  <ScrollView style={styles.varTableScrollView}>
                    {filteredVariables.length === 0 ? (
                      <View style={styles.emptyInspectorState}>
                        <Ionicons name="cube-outline" size={26} color="#334155" />
                        <Text style={styles.emptyInspectorText}>No variables allocated in current step.</Text>
                      </View>
                    ) : (
                      <View style={styles.varTable}>
                        <View style={styles.varTableHeaderRow}>
                          <Text style={[styles.varTh, { width: '28%' }]}>NAME</Text>
                          <Text style={[styles.varTh, { width: '22%' }]}>TYPE</Text>
                          <Text style={[styles.varTh, { width: '24%' }]}>PREVIOUS</Text>
                          <Text style={[styles.varTh, { width: '26%' }]}>CURRENT</Text>
                        </View>

                        {filteredVariables.map((v) => (
                          <View
                            key={v.name}
                            style={[
                              styles.varRow,
                              Boolean(v.changed) && styles.varRowChangedHighlight,
                            ]}
                          >
                            <View style={[styles.varCell, { width: '28%' }]}>
                              <Pressable
                                onPress={() => setSelectedVarHistory(v.name)}
                                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                              >
                                <Ionicons name="time-outline" size={11} color="#64748b" />
                                <Text style={[styles.varName, Boolean(v.changed) && { color: '#22d3ee' }]}>
                                  {v.name}
                                </Text>
                              </Pressable>
                              {Boolean(v.changed) ? (
                                <View style={styles.changedPill}>
                                  <Text style={styles.changedPillText}>MOD</Text>
                                </View>
                              ) : null}
                            </View>

                            <Text style={[styles.varType, { width: '22%' }]}>
                              {v.type || 'auto'}
                            </Text>

                            <Text style={[styles.varPrevVal, { width: '24%' }]} numberOfLines={1}>
                              {v.previous_value && v.previous_value !== '<uninitialized>'
                                ? v.previous_value
                                : '—'}
                            </Text>

                            <View style={[styles.varCell, { width: '26%' }]}>
                              {v.value === '<uninitialized>' ? (
                                <View style={styles.uninitBadge}>
                                  <Text style={styles.uninitBadgeText}>Uninitialized</Text>
                                </View>
                              ) : (
                                <Text
                                  style={[
                                    styles.varValue,
                                    Boolean(v.changed) && { color: '#22d3ee' },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {v.value}
                                </Text>
                              )}
                            </View>
                          </View>
                        ))}
                      </View>
                    )}

                    {/* 2D / 1D MATRIX GRIDS (Integrated in Variables Tab) */}
                    {parsedMatrices.length > 0 ? (
                      <View style={{ marginTop: 12, paddingHorizontal: 12 }}>
                        <Text style={styles.matrixSectionHeaderTitle}>Active Memory Grids</Text>
                        {parsedMatrices.map((m) => (
                          <View key={m.name} style={styles.matrixCard}>
                            <View style={styles.matrixCardHeader}>
                              <Text style={styles.matrixCardTitle}>
                                {m.name} {m.is2D ? `[${m.rows?.length}][${m.rows?.[0]?.length}]` : `[${m.items?.length}]`}
                              </Text>
                              <View style={styles.matrixTypePill}>
                                <Text style={styles.matrixTypePillText}>{m.type}</Text>
                              </View>
                            </View>

                            {m.is2D && m.rows ? (
                              <View style={styles.gridMatrixBox}>
                                {m.rows.map((row, rIdx) => (
                                  <View key={rIdx} style={styles.gridRowWrap}>
                                    {row.map((val, cIdx) => {
                                      const isCellActive =
                                        currentLoopIndices.row === rIdx &&
                                        currentLoopIndices.col === cIdx;
                                      return (
                                        <View
                                          key={cIdx}
                                          style={[
                                            styles.gridCellBlock,
                                            isCellActive && styles.gridCellActiveBorder,
                                          ]}
                                        >
                                          <Text style={styles.gridCoordLabel}>
                                            {rIdx},{cIdx}
                                          </Text>
                                          <Text
                                            style={[
                                              styles.gridCellVal,
                                              isCellActive && { color: '#22d3ee', fontWeight: '800' },
                                            ]}
                                          >
                                            {val}
                                          </Text>
                                        </View>
                                      );
                                    })}
                                  </View>
                                ))}
                              </View>
                            ) : m.items ? (
                              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                <View style={{ flexDirection: 'row', gap: 6 }}>
                                  {m.items.map((val, iIdx) => {
                                    const isCellActive = currentLoopIndices.row === iIdx;
                                    return (
                                      <View
                                        key={iIdx}
                                        style={[
                                          styles.gridCellBlock,
                                          isCellActive && styles.gridCellActiveBorder,
                                        ]}
                                      >
                                        <Text style={styles.gridCoordLabel}>[{iIdx}]</Text>
                                        <Text
                                          style={[
                                            styles.gridCellVal,
                                            isCellActive && { color: '#22d3ee', fontWeight: '800' },
                                          ]}
                                        >
                                          {val}
                                        </Text>
                                      </View>
                                    );
                                  })}
                                </View>
                              </ScrollView>
                            ) : null}
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </ScrollView>
                </View>
              ) : null}

              {/* TAB 2: EXPRESSION EXPLORER */}
              {Boolean(activeTab === 'expression') ? (
                <ScrollView style={styles.tabScrollContent}>
                  {currentEvent?.expression_breakdown ? (
                    <View style={{ gap: 10 }}>
                      <View style={styles.expSectionCard}>
                        <Text style={styles.expSectionHeader}>SOURCE EXPRESSION</Text>
                        <Text style={styles.expBigCode}>
                          {currentEvent.expression_breakdown.source_expression}
                        </Text>
                      </View>

                      {Boolean(currentEvent.expression_breakdown.substituted_expression) ? (
                        <View style={styles.expSectionCard}>
                          <Text style={styles.expSectionHeader}>SUBSTITUTED VALUES</Text>
                          <Text style={styles.expCodeText}>
                            {currentEvent.expression_breakdown.substituted_expression}
                          </Text>
                        </View>
                      ) : null}

                      {Boolean(currentEvent.expression_breakdown.sub_evaluations?.length) ? (
                        <View style={styles.expSectionCard}>
                          <Text style={styles.expSectionHeader}>STEP-BY-STEP EVALUATION</Text>
                          <View style={{ gap: 6, marginTop: 4 }}>
                            {currentEvent.expression_breakdown.sub_evaluations?.map((sub, idx) => (
                              <View key={idx} style={styles.subEvalRow}>
                                <Text style={styles.subEvalExpr}>{sub.expression}</Text>
                                <Ionicons name="arrow-forward" size={11} color="#64748b" />
                                <Text style={styles.subEvalVal}>{sub.value}</Text>
                              </View>
                            ))}
                          </View>
                        </View>
                      ) : null}

                      <View style={styles.resultBannerBox}>
                        <Text style={styles.resultBannerLabel}>FINAL RESULT</Text>
                        <Text style={styles.resultBannerValue}>
                          = {currentEvent.expression_breakdown.result}
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.expSectionCard}>
                      <Text style={styles.expSectionHeader}>CURRENT STATEMENT</Text>
                      <Text style={styles.expBigCode}>
                        {codeLines[activeLineNumber ? activeLineNumber - 1 : 0] || 'Statement'}
                      </Text>
                      <Text style={styles.expStatementNote}>
                        Compound arithmetic and logic statements are automatically broken down into sub-expressions during step evaluation.
                      </Text>
                    </View>
                  )}
                </ScrollView>
              ) : null}

              {/* TAB 3: LOOP EXPLORER */}
              {Boolean(activeTab === 'loop') ? (
                <ScrollView style={styles.tabScrollContent}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
                    <Text style={styles.loopExplorerSubTitle}>Observed Loop Iterations</Text>
                    <Text style={{ color: '#06b6d4', fontSize: 11, fontWeight: '700' }}>
                      {loopIterations.filter((it) => !it.isExit).length} passes
                    </Text>
                  </View>

                  {loopIterations.length === 0 ? (
                    <View style={styles.emptyInspectorState}>
                      <Ionicons name="repeat-outline" size={26} color="#334155" />
                      <Text style={styles.emptyInspectorText}>No loop iterations recorded for this program.</Text>
                    </View>
                  ) : (
                    loopIterations.map((it) => (
                      <Pressable
                        key={it.step}
                        onPress={() => jumpToStep(it.step)}
                        style={[
                          styles.loopIterationCard,
                          it.isCurrent && styles.loopIterationCardActive,
                        ]}
                      >
                        <View style={styles.loopCardTop}>
                          <Text style={[styles.loopCardTitle, it.isCurrent && { color: '#22d3ee' }]}>
                            {it.label} (Step {it.step + 1})
                          </Text>
                          {it.condition ? (
                            <View
                              style={[
                                styles.conditionTruthBadge,
                                it.condition.evaluated_truth ? styles.truthTrue : styles.truthFalse,
                              ]}
                            >
                              <Ionicons
                                name={it.condition.evaluated_truth ? 'checkmark-circle' : 'close-circle'}
                                size={11}
                                color={it.condition.evaluated_truth ? '#10b981' : '#f43f5e'}
                              />
                              <Text
                                style={[
                                  styles.truthBadgeText,
                                  it.condition.evaluated_truth ? { color: '#34d399' } : { color: '#f43f5e' },
                                ]}
                              >
                                {it.condition.evaluated_truth ? 'TRUE' : 'FALSE'}
                              </Text>
                            </View>
                          ) : null}
                        </View>

                        {it.condition ? (
                          <Text style={styles.conditionExprNote}>
                            Guard: <Text style={{ color: '#22d3ee' }}>{it.condition.expression}</Text>
                          </Text>
                        ) : null}

                        {it.variables ? (
                          <View style={styles.loopVarsSnapshotRow}>
                            {Object.entries(it.variables).map(([k, v]) => (
                              <View key={k} style={styles.loopVarChip}>
                                <Text style={styles.loopVarChipText}>
                                  {k}={v.value}
                                </Text>
                              </View>
                            ))}
                          </View>
                        ) : null}
                      </Pressable>
                    ))
                  )}
                </ScrollView>
              ) : null}

              {/* TAB 4: CONTROL FLOW GRAPH */}
              {Boolean(activeTab === 'flow') ? (
                <ScrollView style={styles.tabScrollContent}>
                  <Text style={styles.flowSectionTitle}>Program Execution Path</Text>
                  <View style={{ alignItems: 'center', gap: 6, marginTop: 8 }}>
                    {flowNodes.map((node, index) => {
                      const isActive = node.id === activeFlowNodeId;
                      return (
                        <React.Fragment key={node.id}>
                          <View
                            style={[
                              styles.flowNodeCard,
                              isActive && styles.flowNodeCardActive,
                            ]}
                          >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Text style={styles.flowNodeLine}>Stage {index + 1}</Text>
                              {Boolean(isActive) ? (
                                <View style={styles.pulsingFlowDot} />
                              ) : null}
                            </View>
                            <Text style={[styles.flowNodeText, isActive && { color: '#22d3ee', fontWeight: '700' }]}>
                              {node.label}
                            </Text>
                          </View>

                          {index < flowNodes.length - 1 ? (
                            <Ionicons name="arrow-down" size={13} color="#334155" />
                          ) : null}
                        </React.Fragment>
                      );
                    })}
                  </View>
                </ScrollView>
              ) : null}

              {/* TAB 5: EXPLANATION */}
              {Boolean(activeTab === 'explanation') ? (
                <ScrollView style={styles.tabScrollContent}>
                  <View style={{ gap: 10 }}>
                    <View style={styles.explanationNoticeCard}>
                      <Text style={styles.explanationNoticeTitle}>
                        {currentEvent?.explanation ||
                          `Executing statement at line ${activeLineNumber || 1}.`}
                      </Text>
                    </View>

                    {/* Variable State Changes */}
                    {Boolean(currentEvent?.changes && currentEvent.changes.length > 0) ? (
                      <View style={styles.expSubCard}>
                        <Text style={styles.expSubCardLabel}>VARIABLE STATE CHANGE</Text>
                        {currentEvent?.changes.map((ch, idx) => (
                          <View key={idx} style={styles.expChangeRow}>
                            <Text style={styles.expChangeName}>{ch.name}</Text>
                            <View style={styles.expChangeValRow}>
                              {ch.previous_value !== null && ch.previous_value !== undefined ? (
                                <>
                                  <Text style={styles.expPrevStrike}>{ch.previous_value}</Text>
                                  <Ionicons name="arrow-forward" size={11} color="#64748b" style={{ marginHorizontal: 4 }} />
                                </>
                              ) : null}
                              <Text style={styles.expNewVal}>{ch.new_value}</Text>
                            </View>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    {/* Condition Decision */}
                    {Boolean(currentEvent?.condition) ? (
                      <View style={styles.expSubCard}>
                        <Text style={styles.expSubCardLabel}>CONTROL FLOW DECISION</Text>
                        <Text style={styles.conditionExprText}>
                          {currentEvent?.condition?.explanation ||
                            `Condition '${currentEvent?.condition?.expression}' evaluated.`}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </ScrollView>
              ) : null}

              {/* TAB 6: CALL STACK */}
              {Boolean(activeTab === 'stack') ? (
                <ScrollView style={styles.tabScrollContent}>
                  <Text style={styles.flowSectionTitle}>Runtime Call Stack Frames</Text>
                  {(!currentEvent?.call_stack || currentEvent.call_stack.length === 0) ? (
                    <View style={styles.callStackFrameCard}>
                      <Text style={styles.callStackFrameTitle}>main()</Text>
                      <Text style={styles.callStackFrameSub}>Line {activeLineNumber || 1} • Depth 0 (Base)</Text>
                    </View>
                  ) : (
                    currentEvent.call_stack.map((frame, fIdx) => (
                      <View
                        key={fIdx}
                        style={[
                          styles.callStackFrameCard,
                          fIdx === currentEvent.call_stack.length - 1 && styles.callStackFrameTop,
                        ]}
                      >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                          <Text style={styles.callStackFrameTitle}>{frame.function}()</Text>
                          <Text style={styles.callStackDepthTag}>depth {frame.depth}</Text>
                        </View>
                        <Text style={styles.callStackFrameSub}>Active at line {frame.line}</Text>
                      </View>
                    ))
                  )}
                </ScrollView>
              ) : null}
            </View>

            {/* CONSOLE PANEL (Bottom Right: 176px Fixed Height) */}
            <View style={styles.consolePanelContainer}>
              {/* Console Tab Bar */}
              <View style={styles.consoleTabBar}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Pressable
                    onPress={() => setConsoleTab('stdout')}
                    style={[styles.consoleTabBtn, consoleTab === 'stdout' && styles.consoleTabBtnActive]}
                  >
                    <Ionicons name="terminal-outline" size={12} color={consoleTab === 'stdout' ? '#06b6d4' : '#94a3b8'} />
                    <Text style={[styles.consoleTabBtnText, consoleTab === 'stdout' && styles.consoleTabBtnTextActive]}>
                      Standard Output
                    </Text>
                    {Boolean(currentEvent?.accumulated_stdout || traceResponse?.stdout) ? (
                      <View style={styles.stdoutGreenDot} />
                    ) : null}
                  </Pressable>

                  <Pressable
                    onPress={() => setConsoleTab('stdin')}
                    style={[styles.consoleTabBtn, consoleTab === 'stdin' && styles.consoleTabBtnActive]}
                  >
                    <Ionicons name="log-in-outline" size={12} color={consoleTab === 'stdin' ? '#f59e0b' : '#94a3b8'} />
                    <Text style={[styles.consoleTabBtnText, consoleTab === 'stdin' && { color: '#f59e0b' }]}>
                      Input Stream
                    </Text>
                    <View style={styles.stdinCountBadge}>
                      <Text style={styles.stdinCountText}>
                        {consumedTokensCount}/{stdinTokens.length}
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={() => setConsoleTab('stderr')}
                    style={[styles.consoleTabBtn, consoleTab === 'stderr' && styles.consoleTabBtnActive]}
                  >
                    <Text style={[styles.consoleTabBtnText, consoleTab === 'stderr' && { color: '#f43f5e' }]}>
                      Standard Error
                    </Text>
                    {Boolean(traceResponse?.stderr) ? (
                      <View style={[styles.stdoutGreenDot, { backgroundColor: '#f43f5e' }]} />
                    ) : null}
                  </Pressable>

                  {Boolean(traceResponse?.diagnostics && traceResponse.diagnostics.length > 0) ? (
                    <Pressable
                      onPress={() => setConsoleTab('diagnostics')}
                      style={[styles.consoleTabBtn, consoleTab === 'diagnostics' && styles.consoleTabBtnActive]}
                    >
                      <Ionicons name="alert-circle-outline" size={12} color="#f59e0b" />
                      <Text style={[styles.consoleTabBtnText, consoleTab === 'diagnostics' && { color: '#f59e0b' }]}>
                        Diagnostics ({traceResponse?.diagnostics?.length || 0})
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {consoleTab === 'stdout' ? (
                    <View style={styles.transcriptToggleBox}>
                      <Pressable
                        onPress={() => setStdoutViewMode('transcript')}
                        style={[
                          styles.transcriptToggleBtn,
                          stdoutViewMode === 'transcript' && styles.transcriptToggleBtnActive,
                        ]}
                      >
                        <Text style={[styles.transcriptToggleText, stdoutViewMode === 'transcript' && { color: '#22d3ee' }]}>
                          Transcript
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setStdoutViewMode('raw')}
                        style={[
                          styles.transcriptToggleBtn,
                          stdoutViewMode === 'raw' && styles.transcriptToggleBtnActive,
                        ]}
                      >
                        <Text style={[styles.transcriptToggleText, stdoutViewMode === 'raw' && { color: '#22d3ee' }]}>
                          Raw
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}

                  <Pressable onPress={handleCopyConsole} style={styles.consoleCopyBtn}>
                    <Ionicons
                      name={copiedConsole ? 'checkmark' : 'copy-outline'}
                      size={13}
                      color={copiedConsole ? '#10b981' : '#94a3b8'}
                    />
                  </Pressable>
                </View>
              </View>

              {/* Console Viewport */}
              <ScrollView style={styles.terminalScreen} nestedScrollEnabled>
                {consoleTab === 'stdout' ? (
                  <View style={{ gap: 6 }}>
                    {stdoutViewMode === 'transcript' && Boolean(traceResponse?.input_interactions?.length) ? (
                      <View style={{ gap: 4 }}>
                        {traceResponse?.input_interactions?.map((item, idx) => (
                          <View key={idx}>
                            {Boolean(item.prompt) ? (
                              <Text style={styles.transcriptPromptText}>{item.prompt}</Text>
                            ) : null}
                            <Text style={styles.transcriptResponseText}>{'> '}{item.response}</Text>
                          </View>
                        ))}
                        {Boolean(currentEvent?.accumulated_stdout) ? (
                          <Text style={styles.terminalOutputGreen}>
                            {currentEvent?.accumulated_stdout}
                          </Text>
                        ) : null}
                      </View>
                    ) : (
                      <Text style={styles.terminalOutputGreen}>
                        {currentEvent?.accumulated_stdout ||
                          (currentStep === 0 ? '> Program ready to execute.' : '> [No output emitted yet]')}
                      </Text>
                    )}

                    {/* LIVE INTERACTIVE INPUT PROMPT INLINE TERMINAL BOX */}
                    {Boolean(isAwaitingInput) ? (
                      <View style={styles.interactiveWaitBox}>
                        <View style={styles.waitHeaderRow}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <View style={styles.pulsingWaitDot} />
                            <Text style={styles.waitPromptText}>
                              {traceResponse?.input_prompt?.variable_name
                                ? `Waiting for input: Enter value for '${traceResponse.input_prompt.variable_name}'`
                                : 'Waiting for input (scanf / input):'}
                            </Text>
                          </View>
                          <Pressable onPress={handleAutoFillRemaining} style={styles.autoFillRemainingBtn}>
                            <Ionicons name="sparkles" size={11} color="#06b6d4" />
                            <Text style={styles.autoFillRemainingText}>Auto-fill remaining</Text>
                          </Pressable>
                        </View>

                        <View style={styles.liveInputFormRow}>
                          <Text style={styles.promptArrowText}>{'>'}</Text>
                          <TextInput
                            ref={liveInputRef}
                            style={styles.liveTextInput}
                            placeholder={
                              traceResponse?.input_prompt?.format_spec
                                ? `Enter value (${traceResponse.input_prompt.format_spec})... Press Enter ⏎`
                                : 'Enter value and press Enter ⏎...'
                            }
                            placeholderTextColor="#64748b"
                            value={liveInputValue}
                            onChangeText={setLiveInputValue}
                            onSubmitEditing={handleLiveInputSubmit}
                            autoFocus
                          />
                          <Pressable
                            onPress={handleLiveInputSubmit}
                            disabled={!liveInputValue.trim()}
                            style={[
                              styles.liveSubmitBtn,
                              !liveInputValue.trim() && { opacity: 0.4 },
                            ]}
                          >
                            <Text style={styles.liveSubmitBtnText}>Submit</Text>
                            <Ionicons name="return-down-back" size={12} color="#000" />
                          </Pressable>
                        </View>
                      </View>
                    ) : null}
                  </View>
                ) : consoleTab === 'stdin' ? (
                  <View style={{ padding: 4, gap: 8 }}>
                    {/* Status Banners */}
                    {Boolean(traceResponse?.unused_input_tokens?.length) ? (
                      <View style={styles.bannerAmberBox}>
                        <Ionicons name="alert-circle" size={14} color="#f59e0b" />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.bannerAmberTitle}>Additional Input Remaining Unused</Text>
                          <Text style={styles.bannerAmberDesc}>
                            {traceResponse?.unused_input_tokens.length} input tokens supplied were not read by program.
                          </Text>
                        </View>
                      </View>
                    ) : Boolean(stdinTokens.length > 0 && consumedTokensCount >= stdinTokens.length) ? (
                      <View style={styles.bannerGreenBox}>
                        <Ionicons name="checkmark-circle" size={14} color="#10b981" />
                        <Text style={styles.bannerGreenText}>
                          All {stdinTokens.length} input tokens were consumed by the program.
                        </Text>
                      </View>
                    ) : Boolean(isAwaitingInput) ? (
                      <View style={styles.bannerCyanBox}>
                        <Ionicons name="return-down-back" size={14} color="#06b6d4" />
                        <Text style={styles.bannerCyanText}>
                          Input required: The program is currently paused waiting for user input.
                        </Text>
                      </View>
                    ) : null}

                    {/* Token Stream Chips */}
                    <Text style={{ color: '#94a3b8', fontSize: 11, fontWeight: '600' }}>
                      Token Stream ({consumedTokensCount} of {stdinTokens.length} read):
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {stdinTokens.length === 0 ? (
                        <Text style={{ color: '#64748b', fontSize: 11 }}>No tokens provided in stdin.</Text>
                      ) : (
                        stdinTokens.map((tok, idx) => {
                          const isConsumed = idx < consumedTokensCount;
                          const isReadingNow = isAwaitingInput && idx === consumedTokensCount;

                          return (
                            <View
                              key={idx}
                              style={[
                                styles.tokenChip,
                                isReadingNow
                                  ? styles.tokenReading
                                  : isConsumed
                                  ? styles.tokenConsumed
                                  : styles.tokenUnconsumed,
                              ]}
                            >
                              <Text
                                style={{
                                  fontSize: 11,
                                  fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                                  color: isReadingNow ? '#22d3ee' : isConsumed ? '#34d399' : '#f59e0b',
                                  fontWeight: '700',
                                  textDecorationLine: isConsumed ? 'line-through' : 'none',
                                }}
                              >
                                {tok}
                              </Text>
                              <Text
                                style={{
                                  fontSize: 9,
                                  color: isReadingNow ? '#22d3ee' : '#64748b',
                                  fontWeight: isReadingNow ? '800' : '500',
                                }}
                              >
                                {isReadingNow ? 'READING' : isConsumed ? 'consumed' : 'pending'}
                              </Text>
                            </View>
                          );
                        })
                      )}
                    </View>
                  </View>
                ) : consoleTab === 'stderr' ? (
                  <Text style={[styles.terminalOutputGreen, { color: '#f43f5e' }]}>
                    {traceResponse?.stderr || '> [No errors emitted to stderr]'}
                  </Text>
                ) : (
                  <View style={{ gap: 6 }}>
                    {traceResponse?.diagnostics?.map((diag, dIdx) => (
                      <View key={dIdx} style={styles.diagCard}>
                        <Text style={styles.diagStageText}>
                          [{diag.stage.toUpperCase()}] {diag.severity.toUpperCase()}
                        </Text>
                        <Text style={styles.diagMsgText}>{diag.message}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        ) : null}
      </View>

      {/* 3. BOTTOM FIXED EXECUTION CONTROLS BAR WITH INTERACTIVE SCRUBBER */}
      <View style={styles.bottomExecutionControls}>
        <View style={styles.controlsInner}>
          {/* Action Buttons: Reset, Step Back, Play/Pause, Step Forward */}
          <View style={styles.playbackControlsGroup}>
            <Pressable
              onPress={resetTrace}
              disabled={isAtStart || totalSteps === 0}
              style={[styles.ctrlIconBtn, (isAtStart || totalSteps === 0) && { opacity: 0.3 }]}
            >
              <Ionicons name="refresh" size={16} color="#f8fafc" />
            </Pressable>

            <Pressable
              onPress={stepPrev}
              disabled={isAtStart || totalSteps === 0}
              style={[styles.ctrlIconBtn, (isAtStart || totalSteps === 0) && { opacity: 0.3 }]}
            >
              <Ionicons name="play-back" size={16} color="#f8fafc" />
            </Pressable>

            <Pressable
              onPress={togglePlay}
              disabled={totalSteps === 0 || isAtEnd}
              style={[styles.primaryPlayBtn, (totalSteps === 0 || isAtEnd) && { opacity: 0.3 }]}
            >
              <Ionicons
                name={isPlaying ? 'pause' : 'play'}
                size={19}
                color="#000"
              />
            </Pressable>

            <Pressable
              onPress={advanceStep}
              disabled={totalSteps === 0 || isAtEnd}
              style={[styles.ctrlIconBtn, (totalSteps === 0 || isAtEnd) && { opacity: 0.3 }]}
            >
              <Ionicons name="play-forward" size={16} color="#f8fafc" />
            </Pressable>

            {/* Speed Selector */}
            <View style={styles.speedPillsGroup}>
              {[0.5, 1, 2, 4].map((spd) => (
                <Pressable
                  key={spd}
                  onPress={() => setPlaySpeed(spd)}
                  style={[styles.speedPillBtn, playSpeed === spd && styles.speedPillActive]}
                >
                  <Text style={[styles.speedPillText, playSpeed === spd && styles.speedPillTextActive]}>
                    {spd}x
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* STEP SCRUBBER: INTERACTIVE RANGE SLIDER (User can drag/click on any step) */}
          <View style={styles.sliderTrackerBox}>
            <View style={styles.sliderStatsRow}>
              <Text style={styles.sliderStepCount}>
                Step {totalSteps > 0 ? currentStep + 1 : 0} of {totalSteps}
              </Text>

              {Boolean(isAtEnd) ? (
                <View style={styles.completedBadge}>
                  <Ionicons name="checkmark-circle" size={11} color="#10b981" />
                  <Text style={styles.completedBadgeText}>Completed</Text>
                </View>
              ) : null}

              {Boolean(traceResponse?.truncated) ? (
                <View style={styles.truncatedBadge}>
                  <Ionicons name="alert-circle" size={11} color="#f59e0b" />
                  <Text style={styles.truncatedBadgeText}>Truncated</Text>
                </View>
              ) : null}
            </View>

            {/* INTERACTIVE RANGE SLIDER */}
            <View
              style={styles.interactiveSliderWrap}
              onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
            >
              {Platform.OS === 'web' ? (
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, totalSteps - 1)}
                  value={currentStep}
                  onInput={(e: any) => jumpToStep(parseInt(e.target.value, 10))}
                  onChange={(e: any) => jumpToStep(parseInt(e.target.value, 10))}
                  disabled={totalSteps <= 1}
                  style={{
                    width: '100%',
                    height: 8,
                    cursor: totalSteps > 1 ? 'pointer' : 'default',
                    accentColor: '#06b6d4',
                    background: '#1e293b',
                    borderRadius: 4,
                    outline: 'none',
                  }}
                />
              ) : (
                <View {...panResponder.panHandlers} style={styles.trackBar}>
                  <View
                    style={[
                      styles.trackFill,
                      {
                        width:
                          totalSteps > 1
                            ? `${(currentStep / (totalSteps - 1)) * 100}%`
                            : '0%',
                      },
                    ]}
                  />
                  {totalSteps > 1 ? (
                    <View
                      style={[
                        styles.trackThumb,
                        {
                          left: `${(currentStep / (totalSteps - 1)) * 96}%`,
                        },
                      ]}
                    />
                  ) : null}
                </View>
              )}
            </View>
          </View>
        </View>
      </View>

      {/* 4. INTERACTIVE INPUT SETUP MODAL (Matching InputPromptModal.tsx) */}
      <Modal
        visible={showInputSetupModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowInputSetupModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.inputModalDialog}>
            {/* Modal Header */}
            <View style={styles.inputModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.inputModalIconBox}>
                  <Ionicons name="terminal" size={17} color="#22d3ee" />
                </View>
                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.inputModalTitle}>Program Input Required</Text>
                    {Boolean(inputAnalysis.isMatrixOrArray) ? (
                      <View style={styles.matrixModalBadge}>
                        <Text style={styles.matrixModalBadgeText}>Matrix / 2D Array</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.inputModalSub}>
                    Configure values for <Text style={{ color: '#22d3ee' }}>scanf()</Text> / <Text style={{ color: '#22d3ee' }}>input()</Text> calls.
                  </Text>
                </View>
              </View>
              <Pressable onPress={() => setShowInputSetupModal(false)}>
                <Ionicons name="close" size={19} color="#94a3b8" />
              </Pressable>
            </View>

            {/* Modal Tabs Bar */}
            <View style={styles.inputModalTabsRow}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable
                  onPress={() => setInputModalTab('interactive')}
                  style={[
                    styles.inputModalTabBtn,
                    inputModalTab === 'interactive' && styles.inputModalTabBtnActive,
                  ]}
                >
                  <Ionicons
                    name="list-outline"
                    size={12}
                    color={inputModalTab === 'interactive' ? '#06b6d4' : '#94a3b8'}
                  />
                  <Text
                    style={[
                      styles.inputModalTabText,
                      inputModalTab === 'interactive' && styles.inputModalTabTextActive,
                    ]}
                  >
                    Interactive Fields ({inputAnalysis.breakdown.length || inputAnalysis.expectedCount})
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setInputModalTab('raw')}
                  style={[
                    styles.inputModalTabBtn,
                    inputModalTab === 'raw' && styles.inputModalTabBtnActive,
                  ]}
                >
                  <Ionicons
                    name="terminal-outline"
                    size={12}
                    color={inputModalTab === 'raw' ? '#06b6d4' : '#94a3b8'}
                  />
                  <Text
                    style={[
                      styles.inputModalTabText,
                      inputModalTab === 'raw' && styles.inputModalTabTextActive,
                    ]}
                  >
                    Raw Stream
                  </Text>
                </Pressable>
              </View>

              <Pressable
                onPress={() => {
                  setModalRawStdin(inputAnalysis.suggestedSample);
                  const tokens = inputAnalysis.suggestedSample.trim().split(/\s+/).filter(Boolean);
                  const map: Record<number, string> = {};
                  inputAnalysis.breakdown.forEach((item, idx) => {
                    map[item.id] = tokens[idx] !== undefined ? tokens[idx] : item.sampleValue;
                  });
                  setModalFieldValues(map);
                }}
                style={styles.modalFillSampleBtn}
              >
                <Ionicons name="sparkles" size={11} color="#06b6d4" />
                <Text style={styles.modalFillSampleText}>Fill Sample Values</Text>
              </Pressable>
            </View>

            {/* Modal Body */}
            <ScrollView style={{ maxHeight: 320, padding: 14 }}>
              {inputModalTab === 'interactive' ? (
                <View style={{ gap: 10 }}>
                  {inputAnalysis.breakdown.length > 0 ? (
                    <View
                      style={[
                        styles.interactiveGridWrap,
                        Boolean(inputAnalysis.isMatrixOrArray) && { flexDirection: 'row', flexWrap: 'wrap' },
                      ]}
                    >
                      {inputAnalysis.breakdown.map((item) => (
                        <View
                          key={item.id}
                          style={[
                            styles.interactiveFieldCard,
                            Boolean(inputAnalysis.isMatrixOrArray) && { width: '48%' },
                          ]}
                        >
                          <Text style={styles.fieldPromptLabel} numberOfLines={1}>
                            {item.prompt}
                          </Text>
                          <TextInput
                            style={styles.fieldTextInput}
                            value={modalFieldValues[item.id] ?? item.sampleValue}
                            onChangeText={(val) => {
                              const next = { ...modalFieldValues, [item.id]: val };
                              setModalFieldValues(next);
                              const ordered = inputAnalysis.breakdown.map(
                                (b) => next[b.id] ?? b.sampleValue
                              );
                              setModalRawStdin(ordered.join(' '));
                            }}
                            placeholder={item.sampleValue}
                            placeholderTextColor="#64748b"
                          />
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text style={{ color: '#94a3b8', fontSize: 12 }}>
                      No discrete input prompts detected. Use the Raw Stream tab to type values.
                    </Text>
                  )}
                </View>
              ) : (
                <View style={{ gap: 8 }}>
                  <Text style={{ color: '#94a3b8', fontSize: 11 }}>
                    Raw whitespace or newline separated stream:
                  </Text>
                  <TextInput
                    style={styles.rawModalInput}
                    value={modalRawStdin}
                    onChangeText={setModalRawStdin}
                    multiline
                    placeholder="Enter input tokens..."
                    placeholderTextColor="#64748b"
                  />
                </View>
              )}
            </ScrollView>

            {/* Modal Footer Actions */}
            <View style={styles.inputModalFooter}>
              <Pressable
                onPress={() => setShowInputSetupModal(false)}
                style={styles.modalCancelBtn}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleApplyInputModal}
                style={styles.modalApplyBtn}
              >
                <Ionicons name="play" size={13} color="#000" />
                <Text style={styles.modalApplyBtnText}>Start Visualization</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 5. PREDICTION CHALLENGE MODAL */}
      <Modal
        visible={Boolean(predictionPrompt && predictionDetails)}
        transparent
        animationType="fade"
        onRequestClose={() => setPredictionPrompt(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.predictionModalDialog}>
            <View style={styles.predictionModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={styles.purpleSparkleBox}>
                  <Ionicons name="sparkles" size={16} color="#c084fc" />
                </View>
                <View>
                  <Text style={styles.predictionModalTitle}>Prediction Challenge</Text>
                  <Text style={styles.predictionModalSub}>Test your code mental model</Text>
                </View>
              </View>
            </View>

            <View style={styles.predictionQuestionBox}>
              <Text style={styles.upcomingLineTag}>Upcoming Line {predictionPrompt?.next.line}:</Text>
              <Text style={styles.predictionQuestionText}>{predictionDetails?.question}</Text>
            </View>

            {/* Options */}
            <View style={{ gap: 8, marginVertical: 12 }}>
              {predictionDetails?.options.map((opt) => {
                const isSelected = predictionSelectedOption === opt;
                return (
                  <Pressable
                    key={opt}
                    disabled={predictionSubmitted}
                    onPress={() => setPredictionSelectedOption(opt)}
                    style={[
                      styles.predictionOptionBtn,
                      isSelected && styles.predictionOptionSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.predictionOptionText,
                        isSelected && { color: '#c084fc', fontWeight: '700' },
                      ]}
                    >
                      {opt}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Feedback After Submit */}
            {Boolean(predictionSubmitted) ? (
              <View
                style={[
                  styles.predictionFeedbackCard,
                  predictionSelectedOption === predictionDetails?.correctAnswer
                    ? styles.feedbackCorrect
                    : styles.feedbackIncorrect,
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <Ionicons
                    name={
                      predictionSelectedOption === predictionDetails?.correctAnswer
                        ? 'checkmark-circle'
                        : 'alert-circle'
                    }
                    size={15}
                    color={
                      predictionSelectedOption === predictionDetails?.correctAnswer
                        ? '#10b981'
                        : '#f59e0b'
                    }
                  />
                  <Text
                    style={[
                      styles.feedbackTitleText,
                      predictionSelectedOption === predictionDetails?.correctAnswer
                        ? { color: '#34d399' }
                        : { color: '#f59e0b' },
                    ]}
                  >
                    {predictionSelectedOption === predictionDetails?.correctAnswer
                      ? 'Spot on! Great intuition.'
                      : `Good try! The actual value is: ${predictionDetails?.correctAnswer}`}
                  </Text>
                </View>
                <Text style={styles.feedbackDescText}>
                  {predictionPrompt?.next.explanation || 'Step through to watch the runtime update.'}
                </Text>
              </View>
            ) : null}

            {/* Modal Actions */}
            <View style={styles.predictionFooter}>
              <Pressable
                onPress={() => {
                  setPredictionPrompt(null);
                  stepNext();
                }}
                style={styles.skipPredictionBtn}
              >
                <Text style={styles.skipPredictionText}>Skip Prediction</Text>
              </Pressable>

              {!predictionSubmitted ? (
                <Pressable
                  onPress={() => setPredictionSubmitted(true)}
                  disabled={!predictionSelectedOption}
                  style={[
                    styles.submitAnswerBtn,
                    !predictionSelectedOption && { opacity: 0.4 },
                  ]}
                >
                  <Text style={styles.submitAnswerText}>Submit Answer</Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => {
                    setPredictionPrompt(null);
                    stepNext();
                  }}
                  style={styles.continueStepBtn}
                >
                  <Text style={styles.continueStepText}>Continue Step</Text>
                  <Ionicons name="arrow-forward" size={13} color="#000" />
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* 6. VARIABLE HISTORY MODAL */}
      <Modal
        visible={Boolean(selectedVarHistory)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedVarHistory(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.varHistoryDialog}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="time" size={17} color="#06b6d4" />
                <Text style={styles.modalTitle}>
                  History for <Text style={{ color: '#22d3ee', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }}>{selectedVarHistory}</Text>
                </Text>
              </View>
              <Pressable onPress={() => setSelectedVarHistory(null)}>
                <Ionicons name="close" size={19} color="#94a3b8" />
              </Pressable>
            </View>

            {/* Timeline Trajectory Summary */}
            <View style={styles.historyTrajectoryBar}>
              <Text style={{ color: '#64748b', fontSize: 10, marginRight: 6 }}>Trajectory:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {variableHistoryEntries.map((ent, idx) => (
                    <React.Fragment key={ent.step}>
                      <Pressable
                        onPress={() => {
                          jumpToStep(ent.step);
                          setSelectedVarHistory(null);
                        }}
                        style={[
                          styles.trajectoryPill,
                          ent.isCurrent && styles.trajectoryPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.trajectoryPillText,
                            ent.isCurrent && { color: '#000', fontWeight: '800' },
                          ]}
                        >
                          {ent.value === '<uninitialized>' ? 'Uninit' : ent.value}
                        </Text>
                      </Pressable>
                      {idx < variableHistoryEntries.length - 1 ? (
                        <Ionicons name="arrow-forward" size={11} color="#475569" />
                      ) : null}
                    </React.Fragment>
                  ))}
                </View>
              </ScrollView>
            </View>

            {/* Change Log Entries */}
            <ScrollView style={{ maxHeight: 320, padding: 12 }}>
              {variableHistoryEntries.length === 0 ? (
                <Text style={{ color: '#64748b', fontSize: 12, textAlign: 'center', padding: 20 }}>
                  No mutations recorded for variable `{selectedVarHistory}`.
                </Text>
              ) : (
                variableHistoryEntries.map((ent) => (
                  <Pressable
                    key={ent.step}
                    onPress={() => {
                      jumpToStep(ent.step);
                      setSelectedVarHistory(null);
                    }}
                    style={[
                      styles.varHistoryCard,
                      ent.isCurrent && styles.varHistoryCardActive,
                    ]}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                      <Text style={{ color: '#94a3b8', fontSize: 11, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }}>
                        Step {ent.step + 1} • Line {ent.line}
                      </Text>
                      <View style={styles.changeTypeBadge}>
                        <Text style={styles.changeTypeBadgeText}>{ent.changeType}</Text>
                      </View>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      {ent.previousValue !== null ? (
                        <>
                          <Text style={styles.expPrevStrike}>{ent.previousValue}</Text>
                          <Ionicons name="arrow-forward" size={11} color="#64748b" />
                        </>
                      ) : null}
                      <Text style={styles.historyNewValText}>{ent.value}</Text>
                    </View>
                  </Pressable>
                ))
              )}
            </ScrollView>

            <View style={styles.inputModalFooter}>
              <Pressable
                onPress={() => setSelectedVarHistory(null)}
                style={styles.modalCancelBtn}
              >
                <Text style={styles.modalCancelBtnText}>Close</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 7. KEYBOARD SHORTCUTS MODAL */}
      <Modal
        visible={showShortcutsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowShortcutsModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.shortcutsDialog}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="keypad" size={16} color="#06b6d4" />
                <Text style={styles.modalTitle}>Keyboard Shortcuts</Text>
              </View>
              <Pressable onPress={() => setShowShortcutsModal(false)}>
                <Ionicons name="close" size={19} color="#94a3b8" />
              </Pressable>
            </View>

            <View style={{ gap: 10, paddingVertical: 12 }}>
              <View style={styles.shortcutRow}>
                <Text style={styles.shortcutLabel}>Play / Pause Execution</Text>
                <View style={styles.kbdPill}><Text style={styles.kbdText}>Spacebar</Text></View>
              </View>
              <View style={styles.shortcutRow}>
                <Text style={styles.shortcutLabel}>Step Forward</Text>
                <View style={styles.kbdPill}><Text style={styles.kbdText}>Right Arrow</Text></View>
              </View>
              <View style={styles.shortcutRow}>
                <Text style={styles.shortcutLabel}>Step Backward</Text>
                <View style={styles.kbdPill}><Text style={styles.kbdText}>Left Arrow</Text></View>
              </View>
              <View style={styles.shortcutRow}>
                <Text style={styles.shortcutLabel}>Reset to Beginning</Text>
                <View style={styles.kbdPill}><Text style={styles.kbdText}>Home</Text></View>
              </View>
              <View style={styles.shortcutRow}>
                <Text style={styles.shortcutLabel}>Close Modals / Overlays</Text>
                <View style={styles.kbdPill}><Text style={styles.kbdText}>Escape</Text></View>
              </View>
            </View>

            <View style={styles.inputModalFooter}>
              <Pressable
                onPress={() => setShowShortcutsModal(false)}
                style={styles.modalCancelBtn}
              >
                <Text style={styles.modalCancelBtnText}>Close</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 8. CURRICULUM EXAMPLES SELECTOR MODAL */}
      <Modal
        visible={showExamplesModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowExamplesModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalDialog}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Curriculum Programs ({language.toUpperCase()})</Text>
              <Pressable onPress={() => setShowExamplesModal(false)}>
                <Ionicons name="close" size={19} color="#94a3b8" />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 380 }}>
              {CODE_EXAMPLES.filter((ex) => ex.language === language).map((ex) => (
                <Pressable
                  key={ex.id}
                  onPress={() => {
                    loadExample(ex.id);
                    setShowExamplesModal(false);
                  }}
                  style={[
                    styles.exampleItemCard,
                    selectedExampleId === ex.id && styles.exampleItemCardActive,
                  ]}
                >
                  <View style={styles.exampleItemTop}>
                    <Text style={[styles.exampleItemTitle, selectedExampleId === ex.id && { color: '#22d3ee' }]}>
                      {ex.title}
                    </Text>
                    {Boolean(ex.precomputedTrace) ? (
                      <View style={styles.precomputedBadge}>
                        <Text style={styles.precomputedBadgeText}>Instant Verified</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.exampleItemDesc}>{ex.description}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fullscreenSafe: {
    flex: 1,
    backgroundColor: '#070b14', // Exact TraceWise Dark Canvas
  },

  // 1. TOP HEADER STYLES
  topHeader: {
    height: 56,
    paddingHorizontal: 16,
    backgroundColor: '#0c1322', // TraceWise panel dark
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#0891b2',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#06b6d4',
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandTitleText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  traceWiseBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.4)',
  },
  traceWiseBadgeText: {
    color: '#22d3ee',
    fontSize: 9,
    fontWeight: '700',
  },
  brandTagline: {
    color: '#64748b',
    fontSize: 10,
  },
  headerDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#1e293b',
  },
  langPillContainer: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 2,
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  langPillBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  langPillActive: {
    backgroundColor: '#1e293b',
  },
  langPillText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  langPillTextActive: {
    color: '#22d3ee',
    fontWeight: '700',
  },
  exampleDropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    maxWidth: 220,
  },
  exampleDropdownText: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: '600',
  },
  headerCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusReady: {
    borderColor: '#1e293b',
    backgroundColor: '#090e1a',
  },
  statusDotReady: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#94a3b8',
  },
  statusReadyText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  statusExecuting: {
    borderColor: '#0891b2',
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
  },
  statusExecutingText: {
    color: '#22d3ee',
    fontSize: 11,
    fontWeight: '600',
  },
  statusAwaitingInput: {
    borderColor: 'rgba(245, 158, 11, 0.4)',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
  },
  statusDotAmberPulse: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#f59e0b',
  },
  statusAwaitingInputText: {
    color: '#f59e0b',
    fontSize: 11,
    fontWeight: '700',
  },
  statusVerified: {
    borderColor: '#059669',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  statusVerifiedText: {
    color: '#34d399',
    fontSize: 11,
    fontWeight: '600',
  },
  statusFailed: {
    borderColor: '#e11d48',
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
  },
  statusFailedText: {
    color: '#fb7185',
    fontSize: 11,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  predictionModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  predictionModeBtnActive: {
    backgroundColor: 'rgba(168, 85, 247, 0.15)',
    borderColor: 'rgba(168, 85, 247, 0.4)',
  },
  predictionModeText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  predictionModeTextActive: {
    color: '#c084fc',
    fontWeight: '700',
  },
  predictionPill: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  predictionPillOn: {
    backgroundColor: 'rgba(168, 85, 247, 0.25)',
  },
  predictionPillOff: {
    backgroundColor: '#1e293b',
  },
  predictionPillText: {
    fontSize: 9,
    fontWeight: '800',
  },
  runTraceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#06b6d4',
    shadowColor: '#06b6d4',
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  runTraceBtnText: {
    color: '#000000',
    fontSize: 11,
    fontWeight: '700',
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // MOBILE PANE SWITCHER
  mobileSwitcher: {
    flexDirection: 'row',
    height: 40,
    backgroundColor: '#090e1a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 8,
  },
  mobileSwitchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 30,
    borderRadius: 6,
  },
  mobileSwitchActive: {
    backgroundColor: '#1e293b',
  },
  mobileSwitchText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },

  // 2. MAIN WORKSPACE BODY
  workspaceBody: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#070b14',
  },

  // LEFT COLUMN
  leftColumn: {
    height: '100%',
    borderRightWidth: 1,
    borderRightColor: '#1e293b',
    backgroundColor: '#070b14',
  },
  paneToolbar: {
    height: 38,
    paddingHorizontal: 14,
    backgroundColor: '#090e1a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  paneToolbarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paneToolbarTitle: {
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: '700',
  },
  activeLineTag: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.4)',
  },
  inputWaitLineTag: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  activeLineTagText: {
    color: '#22d3ee',
    fontSize: 10,
    fontWeight: '700',
  },
  editedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  editedTagText: {
    color: '#f59e0b',
    fontSize: 10,
    fontWeight: '600',
  },
  paneToolbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  uploadFileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#0c1322',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  uploadFileText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  toggleEditModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#0c1322',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  toggleEditModeText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },

  // CODE EDITOR
  editorContainer: {
    flex: 1,
    backgroundColor: '#070b14',
  },
  codeTextarea: {
    flex: 1,
    padding: 14,
    color: '#f8fafc',
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  codeGutterScrollView: {
    flex: 1,
  },
  codeScrollContent: {
    paddingVertical: 8,
  },
  codeLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 22,
    paddingHorizontal: 12,
  },
  activeLineRowHighlight: {
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    borderLeftWidth: 3,
    borderLeftColor: '#06b6d4',
  },
  inputLineRowHighlight: {
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    borderLeftWidth: 3,
    borderLeftColor: '#f59e0b',
  },
  lineGutterNumber: {
    width: 28,
    color: '#475569',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  codeContentText: {
    flex: 1,
    color: '#cbd5e1',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    paddingLeft: 8,
  },
  activeLineIndicatorGlyph: {
    marginLeft: 8,
  },

  // STDIN PANEL
  stdinContainer: {
    height: 125,
    backgroundColor: '#090e1a',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    padding: 10,
    justifyContent: 'space-between',
  },
  stdinHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  stdinTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stdinTitleText: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: '700',
  },
  inputRequiredPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  inputRequiredText: {
    color: '#f59e0b',
    fontSize: 9,
    fontWeight: '700',
  },
  autoFillSampleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
  },
  autoFillSampleText: {
    color: '#22d3ee',
    fontSize: 10,
    fontWeight: '700',
  },
  interactiveSetupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#0c1322',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  interactiveSetupText: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '600',
  },
  stdinInputArea: {
    height: 70,
    backgroundColor: '#070b14',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 6,
    padding: 8,
    color: '#f8fafc',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    textAlignVertical: 'top',
  },

  // RIGHT COLUMN
  rightColumn: {
    height: '100%',
    backgroundColor: '#0c1322',
    flexDirection: 'column',
  },
  inspectorTabsHeader: {
    height: 38,
    backgroundColor: '#090e1a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    paddingHorizontal: 6,
    justifyContent: 'center',
  },
  tabsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inspectTabBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  inspectTabActive: {
    backgroundColor: '#1e293b',
  },
  inspectTabText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  inspectTabTextActive: {
    color: '#22d3ee',
    fontWeight: '700',
  },
  inspectorViewport: {
    flex: 1,
    backgroundColor: '#070b14',
  },
  tabContentFull: {
    flex: 1,
  },
  tabScrollContent: {
    flex: 1,
    padding: 12,
  },

  // VARIABLES TAB
  variablesSubheader: {
    height: 34,
    paddingHorizontal: 12,
    backgroundColor: '#090e1a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  searchVarBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: 150,
    height: 24,
    backgroundColor: '#070b14',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 4,
    paddingHorizontal: 6,
  },
  searchVarInput: {
    flex: 1,
    color: '#f8fafc',
    fontSize: 11,
    paddingVertical: 0,
  },
  varCountBadgeText: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '600',
  },
  varTableScrollView: {
    flex: 1,
  },
  varTable: {
    width: '100%',
  },
  varTableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#090e1a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  varTh: {
    color: '#64748b',
    fontSize: 9,
    fontWeight: '700',
  },
  varRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(30, 41, 59, 0.4)',
  },
  varRowChangedHighlight: {
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
  },
  varCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  varName: {
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  changedPill: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
    backgroundColor: '#0891b2',
  },
  changedPillText: {
    color: '#000',
    fontSize: 8,
    fontWeight: '800',
  },
  varType: {
    color: '#a78bfa',
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  varPrevVal: {
    color: '#64748b',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  varValue: {
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  uninitBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  uninitBadgeText: {
    color: '#f59e0b',
    fontSize: 9,
    fontWeight: '700',
  },
  emptyInspectorState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    gap: 8,
  },
  emptyInspectorText: {
    color: '#64748b',
    fontSize: 11,
    textAlign: 'center',
  },

  // MATRIX GRIDS
  matrixSectionHeaderTitle: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  matrixCard: {
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  matrixCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  matrixCardTitle: {
    color: '#22d3ee',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  matrixTypePill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: '#1e293b',
  },
  matrixTypePillText: {
    color: '#a78bfa',
    fontSize: 9,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  gridMatrixBox: {
    gap: 4,
  },
  gridRowWrap: {
    flexDirection: 'row',
    gap: 4,
    flexWrap: 'wrap',
  },
  gridCellBlock: {
    width: 48,
    height: 44,
    borderRadius: 6,
    backgroundColor: '#0c1322',
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridCellActiveBorder: {
    borderColor: '#06b6d4',
    borderWidth: 2,
    backgroundColor: 'rgba(6, 182, 212, 0.2)',
  },
  gridCoordLabel: {
    color: '#64748b',
    fontSize: 8,
    marginBottom: 1,
  },
  gridCellVal: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: '700',
  },

  // EXPRESSIONS TAB
  expSectionCard: {
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 8,
    padding: 12,
    gap: 4,
  },
  expSectionHeader: {
    color: '#64748b',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  expBigCode: {
    color: '#22d3ee',
    fontSize: 14,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginTop: 2,
  },
  expCodeText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  expStatementNote: {
    color: '#64748b',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  subEvalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0c1322',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  subEvalExpr: {
    color: '#94a3b8',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  subEvalVal: {
    color: '#22d3ee',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  resultBannerBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultBannerLabel: {
    color: '#34d399',
    fontSize: 11,
    fontWeight: '700',
  },
  resultBannerValue: {
    color: '#34d399',
    fontSize: 15,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },

  // LOOPS TAB
  loopExplorerSubTitle: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '700',
  },
  loopIterationCard: {
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  loopIterationCardActive: {
    borderColor: '#06b6d4',
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
  },
  loopCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  loopCardTitle: {
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: '700',
  },
  conditionTruthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 1,
  },
  truthTrue: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  truthFalse: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    borderColor: 'rgba(244, 63, 94, 0.4)',
  },
  truthBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  conditionExprNote: {
    color: '#94a3b8',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginBottom: 6,
  },
  loopVarsSnapshotRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  loopVarChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: '#0c1322',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  loopVarChipText: {
    color: '#94a3b8',
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },

  // FLOW GRAPH
  flowSectionTitle: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 8,
  },
  flowNodeCard: {
    width: '100%',
    maxWidth: 280,
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 8,
    padding: 10,
  },
  flowNodeCardActive: {
    borderColor: '#06b6d4',
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
  },
  flowNodeLine: {
    color: '#64748b',
    fontSize: 9,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  pulsingFlowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#06b6d4',
  },
  flowNodeText: {
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },

  // EXPLANATION NOTICES
  explanationNoticeCard: {
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
    borderRadius: 8,
    padding: 12,
  },
  explanationNoticeTitle: {
    color: '#f8fafc',
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
  },
  expSubCard: {
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 8,
    padding: 10,
    gap: 6,
  },
  expSubCardLabel: {
    color: '#64748b',
    fontSize: 9,
    fontWeight: '700',
  },
  expChangeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  expChangeName: {
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  expChangeValRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expPrevStrike: {
    color: '#64748b',
    fontSize: 11,
    textDecorationLine: 'line-through',
  },
  expNewVal: {
    color: '#22d3ee',
    fontSize: 12,
    fontWeight: '700',
  },
  conditionExprText: {
    color: '#cbd5e1',
    fontSize: 11,
    lineHeight: 16,
  },

  // CALL STACK
  callStackFrameCard: {
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  callStackFrameTop: {
    borderColor: '#06b6d4',
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
  },
  callStackFrameTitle: {
    color: '#22d3ee',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  callStackDepthTag: {
    color: '#a78bfa',
    fontSize: 10,
  },
  callStackFrameSub: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },

  // CONSOLE PANEL (176px Fixed Height)
  consolePanelContainer: {
    height: 176,
    backgroundColor: '#080d19',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  consoleTabBar: {
    height: 32,
    backgroundColor: '#090e1a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  consoleTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  consoleTabBtnActive: {
    backgroundColor: '#1e293b',
  },
  consoleTabBtnText: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '600',
  },
  consoleTabBtnTextActive: {
    color: '#22d3ee',
    fontWeight: '700',
  },
  stdoutGreenDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#10b981',
  },
  stdinCountBadge: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: '#070b14',
  },
  stdinCountText: {
    color: '#94a3b8',
    fontSize: 9,
  },
  transcriptToggleBox: {
    flexDirection: 'row',
    backgroundColor: '#070b14',
    borderRadius: 4,
    padding: 1,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  transcriptToggleBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
  },
  transcriptToggleBtnActive: {
    backgroundColor: '#1e293b',
  },
  transcriptToggleText: {
    color: '#64748b',
    fontSize: 9,
    fontWeight: '600',
  },
  consoleCopyBtn: {
    padding: 4,
    borderRadius: 4,
  },
  terminalScreen: {
    flex: 1,
    padding: 10,
    backgroundColor: '#050811',
  },
  terminalOutputGreen: {
    color: '#34d399',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    lineHeight: 18,
  },
  transcriptPromptText: {
    color: '#67e8f9',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  transcriptResponseText: {
    color: '#34d399',
    fontSize: 11,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginBottom: 4,
  },

  // INLINE AWAITING INPUT PROMPT
  interactiveWaitBox: {
    marginTop: 6,
    padding: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.35)',
    gap: 6,
  },
  waitHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pulsingWaitDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#06b6d4',
  },
  waitPromptText: {
    color: '#22d3ee',
    fontSize: 11,
    fontWeight: '700',
  },
  autoFillRemainingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
  },
  autoFillRemainingText: {
    color: '#22d3ee',
    fontSize: 10,
    fontWeight: '600',
  },
  liveInputFormRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  promptArrowText: {
    color: '#06b6d4',
    fontSize: 13,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  liveTextInput: {
    flex: 1,
    height: 28,
    backgroundColor: '#050811',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 0,
    color: '#f8fafc',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  liveSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 28,
    borderRadius: 4,
    backgroundColor: '#06b6d4',
  },
  liveSubmitBtnText: {
    color: '#000000',
    fontSize: 11,
    fontWeight: '700',
  },

  // STDIN TOKEN CHIPS & BANNERS
  bannerAmberBox: {
    flexDirection: 'row',
    gap: 8,
    padding: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  bannerAmberTitle: {
    color: '#f59e0b',
    fontSize: 11,
    fontWeight: '700',
  },
  bannerAmberDesc: {
    color: '#cbd5e1',
    fontSize: 10,
    marginTop: 1,
  },
  bannerGreenBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  bannerGreenText: {
    color: '#34d399',
    fontSize: 11,
    fontWeight: '600',
  },
  bannerCyanBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.35)',
  },
  bannerCyanText: {
    color: '#22d3ee',
    fontSize: 11,
    fontWeight: '600',
  },
  tokenChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    backgroundColor: '#090e1a',
  },
  tokenConsumed: {
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  tokenReading: {
    borderColor: '#06b6d4',
    borderWidth: 2,
    backgroundColor: 'rgba(6, 182, 212, 0.2)',
  },
  tokenUnconsumed: {
    borderColor: '#f59e0b',
  },
  diagCard: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    borderRadius: 6,
    padding: 8,
  },
  diagStageText: {
    color: '#f59e0b',
    fontSize: 9,
    fontWeight: '700',
  },
  diagMsgText: {
    color: '#cbd5e1',
    fontSize: 11,
    marginTop: 2,
  },

  // 3. BOTTOM FIXED PLAYBACK CONTROLS
  bottomExecutionControls: {
    height: 62,
    backgroundColor: '#0c1322',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  controlsInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playbackControlsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ctrlIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPlayBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#06b6d4',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#06b6d4',
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  speedPillsGroup: {
    flexDirection: 'row',
    backgroundColor: '#090e1a',
    borderRadius: 6,
    padding: 2,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginLeft: 6,
  },
  speedPillBtn: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  speedPillActive: {
    backgroundColor: '#1e293b',
  },
  speedPillText: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '700',
  },
  speedPillTextActive: {
    color: '#22d3ee',
  },

  // STEP SCRUBBER SLIDER
  sliderTrackerBox: {
    flex: 1,
    maxWidth: 420,
    marginLeft: 16,
    gap: 4,
  },
  sliderStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sliderStepCount: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  completedBadgeText: {
    color: '#34d399',
    fontSize: 10,
    fontWeight: '700',
  },
  truncatedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  truncatedBadgeText: {
    color: '#f59e0b',
    fontSize: 10,
    fontWeight: '700',
  },
  interactiveSliderWrap: {
    width: '100%',
    justifyContent: 'center',
  },
  trackBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1e293b',
    position: 'relative',
    justifyContent: 'center',
  },
  trackFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#06b6d4',
  },
  trackThumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#22d3ee',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    top: -3,
  },

  // 4. INTERACTIVE INPUT SETUP MODAL STYLES
  inputModalDialog: {
    width: '100%',
    maxWidth: 540,
    backgroundColor: '#0b1325',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 16,
  },
  inputModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#090e1c',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  inputModalIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputModalTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  matrixModalBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(6, 182, 212, 0.2)',
    borderWidth: 1,
    borderColor: '#0891b2',
  },
  matrixModalBadgeText: {
    color: '#22d3ee',
    fontSize: 9,
    fontWeight: '700',
  },
  inputModalSub: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  inputModalTabsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#080d19',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  inputModalTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  inputModalTabBtnActive: {
    backgroundColor: '#1e293b',
  },
  inputModalTabText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  inputModalTabTextActive: {
    color: '#22d3ee',
    fontWeight: '700',
  },
  modalFillSampleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
  },
  modalFillSampleText: {
    color: '#22d3ee',
    fontSize: 10,
    fontWeight: '700',
  },
  interactiveGridWrap: {
    gap: 8,
  },
  interactiveFieldCard: {
    backgroundColor: '#090e1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 10,
    gap: 6,
  },
  fieldPromptLabel: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  fieldTextInput: {
    height: 30,
    backgroundColor: '#0c1322',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 4,
    paddingHorizontal: 8,
    color: '#22d3ee',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '700',
  },
  rawModalInput: {
    height: 120,
    backgroundColor: '#0c1322',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 8,
    padding: 10,
    color: '#f8fafc',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    textAlignVertical: 'top',
  },
  inputModalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: '#090e1c',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  modalCancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  modalCancelBtnText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  modalApplyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
    backgroundColor: '#06b6d4',
  },
  modalApplyBtnText: {
    color: '#000000',
    fontSize: 11,
    fontWeight: '700',
  },

  // 5. PREDICTION CHALLENGE MODAL
  predictionModalDialog: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#0c1322',
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.4)',
    borderRadius: 12,
    padding: 16,
  },
  predictionModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  purpleSparkleBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(168, 85, 247, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  predictionModalTitle: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '700',
  },
  predictionModalSub: {
    color: '#c084fc',
    fontSize: 10,
    fontWeight: '600',
  },
  predictionQuestionBox: {
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 8,
    padding: 10,
  },
  upcomingLineTag: {
    color: '#64748b',
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginBottom: 2,
  },
  predictionQuestionText: {
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: '700',
  },
  predictionOptionBtn: {
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 8,
    padding: 10,
  },
  predictionOptionSelected: {
    borderColor: '#a855f7',
    backgroundColor: 'rgba(168, 85, 247, 0.15)',
  },
  predictionOptionText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  predictionFeedbackCard: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginVertical: 8,
  },
  feedbackCorrect: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  feedbackIncorrect: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  feedbackTitleText: {
    fontSize: 11,
    fontWeight: '700',
  },
  feedbackDescText: {
    color: '#cbd5e1',
    fontSize: 11,
    lineHeight: 16,
  },
  predictionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  skipPredictionBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  skipPredictionText: {
    color: '#64748b',
    fontSize: 11,
  },
  submitAnswerBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#a855f7',
  },
  submitAnswerText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  continueStepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#06b6d4',
  },
  continueStepText: {
    color: '#000000',
    fontSize: 11,
    fontWeight: '700',
  },

  // 6. VARIABLE HISTORY MODAL
  varHistoryDialog: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#0c1322',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    overflow: 'hidden',
  },
  historyTrajectoryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#090e1a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  trajectoryPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: '#1e293b',
  },
  trajectoryPillActive: {
    backgroundColor: '#06b6d4',
  },
  trajectoryPillText: {
    color: '#cbd5e1',
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '600',
  },
  varHistoryCard: {
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  varHistoryCardActive: {
    borderColor: '#06b6d4',
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
  },
  changeTypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
  },
  changeTypeBadgeText: {
    color: '#22d3ee',
    fontSize: 8,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  historyNewValText: {
    color: '#22d3ee',
    fontSize: 12,
    fontWeight: '800',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },

  // 7. KEYBOARD SHORTCUTS MODAL
  shortcutsDialog: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#0c1322',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
  },
  shortcutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  shortcutLabel: {
    color: '#cbd5e1',
    fontSize: 12,
  },
  kbdPill: {
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  kbdText: {
    color: '#f8fafc',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '600',
  },

  // 8. EXAMPLES MODAL DIALOG
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalDialog: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#0c1322',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    paddingBottom: 8,
  },
  modalTitle: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '700',
  },
  exampleItemCard: {
    backgroundColor: '#090e1a',
    borderWidth: 1,
    borderColor: '#1e293b',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  exampleItemCardActive: {
    borderColor: '#06b6d4',
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
  },
  exampleItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  exampleItemTitle: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '700',
  },
  precomputedBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  precomputedBadgeText: {
    color: '#34d399',
    fontSize: 9,
    fontWeight: '700',
  },
  exampleItemDesc: {
    color: '#94a3b8',
    fontSize: 11,
    lineHeight: 16,
  },
});
