import { useEffect, useState, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useStore } from '@/store/store';
import { UiHost } from '@/ui/ui';
import { TabBar } from './TabBar';
import { useTheme } from './useTheme';
import { HomeScreen } from '@/features/home/HomeScreen';
import { Onboarding } from '@/features/onboarding/Onboarding';
import { ProfileScreen } from '@/features/profile/ProfileScreen';
import { ProfileEdit } from '@/features/profile/ProfileEdit';
import { SettingsScreen } from '@/features/profile/SettingsScreen';
import { DataScreen } from '@/features/profile/DataScreen';
import { GoalsScreen } from '@/features/profile/GoalsScreen';
import { HelpScreen } from '@/features/profile/HelpScreen';
import { TrainHub } from '@/features/train/TrainHub';
import { SessionScreen } from '@/features/train/SessionScreen';
import { SportLogScreen } from '@/features/train/SportLogScreen';
import { LibraryScreen } from '@/features/train/LibraryScreen';
import { ExerciseDetail } from '@/features/train/ExerciseDetail';
import { CustomExerciseForm } from '@/features/train/CustomExerciseForm';
import { RoutinesScreen, RoutineEditor } from '@/features/train/Routines';
import { HistoryScreen, LogDetail } from '@/features/train/History';
import { TimerScreen } from '@/features/train/TimerScreen';
import { HomeWorkouts } from '@/features/train/HomeWorkouts';
import { CoachScreen } from '@/features/coach/CoachScreen';
import { CoachResult } from '@/features/coach/CoachResult';
import { PlanResult } from '@/features/coach/PlanResult';
import { CalendarScreen } from '@/features/coach/CalendarScreen';
import { RecoveryScreen } from '@/features/coach/RecoveryScreen';
import { ProgramsScreen } from '@/features/coach/ProgramsScreen';
import { ProgressScreen } from '@/features/progress/ProgressScreen';
import { RecordsScreen } from '@/features/progress/RecordsScreen';
import { MusclesScreen } from '@/features/muscles/MusclesScreen';
import { ScanScreen } from '@/features/muscles/ScanScreen';
import { RanksScreen } from '@/features/progress/RanksScreen';
import { ChallengesScreen } from '@/features/progress/ChallengesScreen';
import { FriendsScreen } from '@/features/social/FriendsScreen';
import { BrandLockup } from '@/components/Logo';
import { Smartphone } from 'lucide-react';

/** Solo vertical: en horizontal se cubre la app con un aviso para girar el móvil. */
const RotateLock = () => (
  <div className="rotate-lock" role="alert">
    <Smartphone size={44} strokeWidth={1.8} />
    <div className="h3">Gira el móvil</div>
    <div className="small muted">ATHLETIC OS se usa en vertical.</div>
  </div>
);

const useHydrated = () => {
  const [h, setH] = useState(useStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setH(true));
    setH(useStore.persist.hasHydrated());
    // Si la lectura del almacenamiento fallara, no bloquear la app en la pantalla de carga
    const t = setTimeout(() => setH(true), 3000);
    return () => {
      unsub();
      clearTimeout(t);
    };
  }, []);
  return h;
};

const ScrollTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    document.getElementById('scroller')?.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
};

const Shell = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  const hideTabs = pathname.startsWith('/train/session') || pathname.startsWith('/onboarding');
  return (
    <div className="app">
      <main id="scroller" className="app-scroll">
        {children}
      </main>
      {!hideTabs && <TabBar />}
    </div>
  );
};

const Routed = () => {
  const profile = useStore((s) => s.profile);
  if (!profile)
    return (
      <Routes>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="*" element={<Navigate to="/onboarding" replace />} />
      </Routes>
    );
  return (
    <Routes>
      <Route path="/" element={<HomeScreen />} />
      <Route path="/coach" element={<CoachScreen />} />
      <Route path="/coach/result" element={<CoachResult />} />
      <Route path="/coach/plan" element={<PlanResult />} />
      <Route path="/coach/calendar" element={<CalendarScreen />} />
      <Route path="/coach/recovery" element={<RecoveryScreen />} />
      <Route path="/coach/programs" element={<ProgramsScreen />} />
      <Route path="/train" element={<TrainHub />} />
      <Route path="/train/session" element={<SessionScreen />} />
      <Route path="/train/log/:sport" element={<SportLogScreen />} />
      <Route path="/train/home" element={<HomeWorkouts />} />
      <Route path="/train/library" element={<LibraryScreen />} />
      <Route path="/train/exercise/new" element={<CustomExerciseForm />} />
      <Route path="/train/exercise/:id/edit" element={<CustomExerciseForm />} />
      <Route path="/train/exercise/:id" element={<ExerciseDetail />} />
      <Route path="/train/routines" element={<RoutinesScreen />} />
      <Route path="/train/routines/:id" element={<RoutineEditor />} />
      <Route path="/train/history" element={<HistoryScreen />} />
      <Route path="/train/history/:id" element={<LogDetail />} />
      <Route path="/train/timer" element={<TimerScreen />} />
      <Route path="/progress" element={<ProgressScreen />} />
      <Route path="/progress/records" element={<RecordsScreen />} />
      <Route path="/muscles" element={<MusclesScreen />} />
      <Route path="/muscles/scan" element={<ScanScreen />} />
      <Route path="/progress/body" element={<Navigate to="/muscles" replace />} />
      <Route path="/progress/ranks" element={<RanksScreen />} />
      <Route path="/progress/challenges" element={<ChallengesScreen />} />
      <Route path="/friends" element={<FriendsScreen />} />
      <Route path="/profile" element={<ProfileScreen />} />
      <Route path="/profile/edit" element={<ProfileEdit />} />
      <Route path="/profile/settings" element={<SettingsScreen />} />
      <Route path="/profile/data" element={<DataScreen />} />
      <Route path="/profile/goals" element={<GoalsScreen />} />
      <Route path="/profile/help" element={<HelpScreen />} />
      <Route path="/onboarding" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export const App = () => {
  useTheme();
  const hydrated = useHydrated();
  if (!hydrated)
    return (
      <div className="splash">
        <BrandLockup />
      </div>
    );
  return (
    <HashRouter>
      <ScrollTop />
      <Shell>
        <Routed />
      </Shell>
      <UiHost />
      <RotateLock />
    </HashRouter>
  );
};
