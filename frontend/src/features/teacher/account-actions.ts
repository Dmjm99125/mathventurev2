import { useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/lib/auth';
import { rememberTeacherReturnPath } from './model/student-return';

export function useTeacherStudentAccountActions() {
  const { viewStudentAccount, viewingStudent } = useAuth();
  const [location, setLocation] = useLocation();
  const [viewError, setViewError] = useState<string | null>(null);
  const [viewingStudentId, setViewingStudentId] = useState<string | null>(null);

  const viewStudent = async (studentId: string) => {
    setViewError(null);
    setViewingStudentId(studentId);
    try {
      await viewStudentAccount(studentId);
      rememberTeacherReturnPath(location);
      setLocation('/student');
    } catch (caught) {
      setViewError(
        caught instanceof Error
          ? caught.message
          : "We couldn't open that student account right now.",
      );
    } finally {
      setViewingStudentId(null);
    }
  };

  return {
    viewStudent,
    viewError,
    viewingStudent,
    viewingStudentId,
  };
}
