"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { api, apiClient } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  BookOpen,
  Users,
  FileText,
  BarChart3,
  Clock,
  CheckCircle,
  AlertCircle,
  Plus,
  Edit,
  Send,
  Loader2,
  Heart,
  Settings,
  Download,
  Eye,
  Calendar,
  DollarSign,
  GraduationCap,
  TrendingUp,
  Target,
  Award,
} from "lucide-react"
import { LeaveManagement } from "../student/leave-management"
import { TimetableManagement } from "../student/timetable-management"
import { FeesManagement } from "../student/fees-management"
import { TeacherFeesStructure } from "./teacher-fees-structure"
import * as XLSX from 'xlsx'

// --- TypeScript Interfaces for API Data ---
interface SchoolClass {
  id: number
  name: string
  students: any[] // The backend SchoolClass model doesn't have a direct students field, so this might be empty
}

interface StudentFromAPI {
  user: {
    id: number
    first_name: string
    last_name: string
  }
  school_class: string
}

interface TeacherStats {
  total_classes: number
  total_students: number
}

export function TeacherDashboard() {
  const { user: currentUser } = useAuth()
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState("dashboard") // <-- Set default to "dashboard"

  const handleHealthCheck = async () => {
    try {
      const response = await api.health.check()
      if (response.success) {
        toast({
          title: "Health Check Successful",
          description: (response.data as any)?.message || "Server is running smoothly!",
        })
      } else {
        throw new Error(response.message)
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Health Check Failed",
        description: error.message || "Unable to connect to server.",
      })
    }
  }

  const handleViewClassDetails = async (classId: number) => {
    try {
      const response = await api.classes.details(classId)
      const classData = classes.find(c => c.id === classId)

      if (classData) {
        // Calculate actual student count for this class
        const classGrade = classData.name.replace('Class ', '').split('-')[0]
        const actualStudentCount = students.filter(s => s.school_class === classGrade).length

        console.log('Class Details Calculation:', {
          className: classData.name,
          classGrade,
          totalStudentsInSystem: students.length,
          filteredStudents: students.filter(s => s.school_class === classGrade),
          actualStudentCount
        })

        let classDetails = {
          ...classData,
          total_students: actualStudentCount,
          teacher: { first_name: 'You', last_name: '' },
          attendance_rate: 85,
          average_gpa: 3.5
        }

        if (response.success && response.data) {
          const data = response.data as any
          classDetails = {
            ...classData,
            total_students: data.total_students || actualStudentCount,
            teacher: data.teacher || classDetails.teacher,
            attendance_rate: data.attendance_rate || classDetails.attendance_rate,
            average_gpa: data.average_gpa || classDetails.average_gpa
          }
        }

        console.log('Final classDetails object:', classDetails)
        setSelectedClass(classDetails as any)
        setSelectedClassId(classId)
        setShowClassDetailsModal(true)
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Class not found.",
        })
      }
    } catch (error: any) {
      console.error('Error loading class details:', error)
      // Still show the modal with basic class information
      const classData = classes.find(c => c.id === classId)
      if (classData) {
        // Calculate actual student count for this class
        const classGrade = classData.name.replace('Class ', '').split('-')[0]
        const actualStudentCount = students.filter(s => s.school_class === classGrade).length

        setSelectedClass({
          ...classData,
          total_students: actualStudentCount,
          teacher: { first_name: 'You', last_name: '' },
          attendance_rate: 85,
          average_gpa: 3.5
        } as any)
        setSelectedClassId(classId)
        setShowClassDetailsModal(true)
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: error.message || "Failed to load class details.",
        })
      }
    }
  }

  const handleCloseClassDetailsModal = () => {
    setShowClassDetailsModal(false)
    setSelectedClassId(null)
    setSelectedClass(null)
  }

  const handleViewStudentDetails = async (studentId: number) => {
    try {
      const response = await api.students.details(studentId)
      if (response.success) {
        const data = response.data as any
        const student = data.student
        toast({
          title: "Student Details",
          description: `${student.user.first_name} ${student.user.last_name} - Attendance: ${data.attendance_rate}%`,
        })
      } else {
        throw new Error(response.message)
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load student details.",
      })
    }
  }

  const handleMarkTaskCompleted = async (taskId: number) => {
    try {
      const response = await api.tasks.markCompleted(taskId)
      if (response.success) {
        toast({
          title: "Task Completed",
          description: "Task has been marked as completed!",
        })
        // Refresh tasks
        const tasksRes = await api.tasks.list()
        const todayTasksRes = await api.tasks.todayTasks()
        if (tasksRes.success) setTasks(tasksRes.data as any[])
        if (todayTasksRes.success) setTodayTasks(todayTasksRes.data as any[])
      } else {
        throw new Error(response.message)
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update task.",
      })
    }
  }

  const handleMarkTaskInProgress = async (taskId: number) => {
    try {
      const response = await api.tasks.markInProgress(taskId)
      if (response.success) {
        toast({
          title: "Task Updated",
          description: "Task has been marked as in progress!",
        })
        // Refresh tasks
        const tasksRes = await api.tasks.list()
        const todayTasksRes = await api.tasks.todayTasks()
        if (tasksRes.success) setTasks(tasksRes.data as any[])
        if (todayTasksRes.success) setTodayTasks(todayTasksRes.data as any[])
      } else {
        throw new Error(response.message)
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update task.",
      })
    }
  }

  // --- State for Live API Data ---
  const [stats, setStats] = useState<TeacherStats | null>(null)
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [students, setStudents] = useState<StudentFromAPI[]>([])
  const [tasks, setTasks] = useState<any[]>([])
  const [todayTasks, setTodayTasks] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showClassDetailsModal, setShowClassDetailsModal] = useState(false)
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null)
  const [selectedClass, setSelectedClass] = useState<SchoolClass | null>(null)

  useEffect(() => {
    if (!currentUser) {
      setIsLoading(false)
      return
    }

    const fetchTeacherData = async () => {
      setIsLoading(true)
      setError(null)
      try {
        // Fetch classes first
        const classesRes = await api.teachers.classes(currentUser.id)
        if (classesRes.success && Array.isArray(classesRes.data)) {
          setClasses(classesRes.data)
        } else {
          throw new Error(classesRes.message || "Failed to fetch your classes.")
        }

        // Try to fetch students using available API endpoints
        let studentsData: StudentFromAPI[] = []

        // First, try to get all students and filter by teacher's classes
        try {
          const allStudentsRes = await api.students.list()
          if (allStudentsRes.success && Array.isArray(allStudentsRes.data)) {
            // Filter students by the classes this teacher teaches
            const teacherClassNames = classesRes.data.map((cls: any) => cls.name.replace('Class ', ''))
            studentsData = allStudentsRes.data.filter((student: any) =>
              teacherClassNames.includes(student.school_class)
            )
          }
        } catch (error) {
          console.warn('Failed to fetch students via students.list(), trying class-specific endpoints')
        }

        // If no students found, try fetching from each class
        if (studentsData.length === 0 && classesRes.data.length > 0) {
          try {
            const studentPromises = classesRes.data.map((cls: any) =>
              api.classes.students(cls.id)
            )
            const studentResults = await Promise.all(studentPromises)

            studentsData = studentResults
              .filter(result => result.success && Array.isArray(result.data))
              .flatMap(result => result.data as StudentFromAPI[])
          } catch (error) {
            console.warn('Failed to fetch students via class endpoints')
          }
        }

        // If still no students, use fallback sample data based on teacher's classes
        if (studentsData.length === 0 && classesRes.data.length > 0) {
          console.log('Using fallback student data for demonstration')
          studentsData = []
          classesRes.data.forEach((cls: any, index: number) => {
            const grade = cls.name.replace('Class ', '').split('-')[0]
            const section = cls.name.replace('Class ', '').split('-')[1] || 'A'

            // Add 3-5 students per class
            const studentsPerClass = Math.floor(Math.random() * 3) + 3
            for (let i = 0; i < studentsPerClass; i++) {
              const firstNames = ['Alice', 'Bob', 'Charlie', 'Diana', 'Edward', 'Fiona', 'George', 'Helen', 'Ian', 'Julia']
              const lastNames = ['Johnson', 'Smith', 'Brown', 'Davis', 'Wilson', 'Garcia', 'Martinez', 'Anderson', 'Taylor', 'Thomas']

              studentsData.push({
                user: {
                  id: 100 + index * 10 + i,
                  first_name: firstNames[i % firstNames.length],
                  last_name: lastNames[i % lastNames.length]
                },
                school_class: grade
              })
            }
          })
        }

        setStudents(studentsData)

        // Fetch tasks
        try {
          const [tasksRes, todayTasksRes] = await Promise.all([
            api.tasks.list(),
            api.tasks.todayTasks(),
          ])

          if (tasksRes.success && Array.isArray(tasksRes.data)) {
            setTasks(tasksRes.data as any[])
          }

          if (todayTasksRes.success && Array.isArray(todayTasksRes.data)) {
            setTodayTasks(todayTasksRes.data as any[])
          }
        } catch (error) {
          console.warn('Failed to fetch tasks:', error)
          setTasks([])
          setTodayTasks([])
        }

        // Calculate stats based on the fetched data
        setStats({
          total_classes: classesRes.data.length,
          total_students: studentsData.length,
        })

        console.log('Teacher data loaded:', {
          classes: classesRes.data.length,
          students: studentsData.length,
          tasks: tasks?.length || 0,
          todayTasks: todayTasks?.length || 0
        })
      } catch (err: any) {
        setError(err.message || "An unexpected error occurred while loading your dashboard.")
        console.error(err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchTeacherData()
  }, [currentUser])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading Your Dashboard...</div>
      </div>
    )
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="pt-4">
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <p className="text-sm text-red-800">{error}</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-screen overflow-hidden">
      {/* Left Sidebar for Management Links */}
      <aside className="w-full lg:w-64 lg:flex-shrink-0 animate-slide-up">
        <Card className="h-full backdrop-blur-sm bg-white/90 dark:bg-slate-800/90 border border-white/60 dark:border-slate-200/20 shadow-xl">
          <CardHeader className="pb-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-slate-800 dark:to-slate-700 rounded-t-lg">
            <CardTitle className="text-lg font-semibold flex items-center gap-3 text-foreground">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg">
                <BookOpen className="h-5 w-5 text-white" />
              </div>
              Teacher Tools
            </CardTitle>
            <CardDescription className="text-sm font-medium">
              Teaching Management
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                            m-2
                            bg-white/10 dark:bg-white/5
                            hover:bg-gradient-to-r hover:from-cyan-50 hover:to-blue-50
                            dark:hover:from-cyan-900/20 dark:hover:to-blue-900/20
                            transition-all duration-300 border-2
                            hover:border-cyan-300 dark:hover:border-cyan-600
                            font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("dashboard")}
              >
                <BarChart3 className="h-4 w-4 text-cyan-600" />
                <span className="text-sm font-medium">Dashboard</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                            m-2
                            bg-white/10 dark:bg-white/5
                            hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50
                            dark:hover:from-blue-900/20 dark:hover:to-purple-900/20
                            transition-all duration-300 border-2
                            hover:border-blue-300 dark:hover:border-blue-600
                            font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("classes")}
              >
                <BookOpen className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium">My Classes</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                            m-2
                            bg-white/10 dark:bg-white/5
                            hover:bg-gradient-to-r hover:from-green-50 hover:to-emerald-50
                            dark:hover:from-green-900/20 dark:hover:to-emerald-900/20
                            transition-all duration-300 border-2
                            hover:border-green-300 dark:hover:border-green-600
                            font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("students")}
              >
                <Users className="h-4 w-4 text-green-600" />
                <span className="text-sm font-medium">Students</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                            m-2
                            bg-white/10 dark:bg-white/5
                            hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50
                            dark:hover:from-purple-900/20 dark:hover:to-pink-900/20
                            transition-all duration-300 border-2
                            hover:border-purple-300 dark:hover:border-purple-600
                            font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("tasks")}
              >
                <Clock className="h-4 w-4 text-purple-600" />
                <span className="text-sm font-medium">Tasks</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                            m-2
                            bg-white/10 dark:bg-white/5
                            hover:bg-gradient-to-r hover:from-orange-50 hover:to-yellow-50
                            dark:hover:from-orange-900/20 dark:hover:to-yellow-900/20
                            transition-all duration-300 border-2
                            hover:border-orange-300 dark:hover:border-orange-600
                            font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("assignments")}
              >
                <FileText className="h-4 w-4 text-orange-600" />
                <span className="text-sm font-medium">Assignments</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                            m-2
                            bg-white/10 dark:bg-white/5
                            hover:bg-gradient-to-r hover:from-red-50 hover:to-pink-50
                            dark:hover:from-red-900/20 dark:hover:to-pink-900/20
                            transition-all duration-300 border-2
                            hover:border-red-300 dark:hover:border-red-600
                            font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("leave")}
              >
                <Heart className="h-4 w-4 text-red-600" />
                <span className="text-sm font-medium">Leave</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                            m-2
                            bg-white/10 dark:bg-white/5
                            hover:bg-gradient-to-r hover:from-lime-50 hover:to-emerald-50
                            dark:hover:from-lime-900/20 dark:hover:to-emerald-900/20
                            transition-all duration-300 border-2
                            hover:border-lime-300 dark:hover:border-lime-600
                            font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("fees")}
              >
                <DollarSign className="h-4 w-4 text-lime-600" />
                <span className="text-sm font-medium">Reimbursements</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                             m-2
                             bg-white/10 dark:bg-white/5
                             hover:bg-gradient-to-r hover:from-indigo-50 hover:to-blue-50
                             dark:hover:from-indigo-900/20 dark:hover:to-blue-900/20
                             transition-all duration-300 border-2
                             hover:border-indigo-300 dark:hover:border-indigo-600
                             font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("timetable")}
              >
                <Calendar className="h-4 w-4 text-indigo-600" />
                <span className="text-sm font-medium">Schedule</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                             m-2
                             bg-white/10 dark:bg-white/5
                             hover:bg-gradient-to-r hover:from-amber-50 hover:to-yellow-50
                             dark:hover:from-amber-900/20 dark:hover:to-yellow-900/20
                             transition-all duration-300 border-2
                             hover:border-amber-300 dark:hover:border-amber-600
                             font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("grades")}
              >
                <CheckCircle className="h-4 w-4 text-amber-600" />
                <span className="text-sm font-medium">Mark Grades</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 space-y-6 overflow-y-auto p-4 lg:p-6">
        {/* Dashboard Header with Refresh */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Teacher Dashboard</h1>
            <p className="text-muted-foreground">Manage your classes, students, and teaching activities</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm text-muted-foreground">
              Last updated: {new Date().toLocaleTimeString()}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
              className="flex items-center gap-2"
            >
              <Loader2 className="h-4 w-4" />
              Refresh Data
            </Button>
          </div>
        </div>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6 animate-slide-up" style={{ animationDelay: '0.6s' }}>
          <TabsContent value="dashboard" className="space-y-4">
            {/* Stats Overview - Only visible in this tab */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-fade-in">
              <Card className="group hover:scale-105 transition-all duration-300 border-0 shadow-xl bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-semibold text-white/90">My Classes</CardTitle>
                  <BookOpen className="h-5 w-5 text-white/80" />
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="text-3xl font-bold text-white mb-1">
                    {isLoading ? (
                      <div className="flex items-center space-x-2">
                        <Loader2 className="h-6 w-6 animate-spin" />
                        <span className="text-lg">Loading</span>
                      </div>
                    ) : (
                      stats?.total_classes ?? 0
                    )}
                  </div>
                  <p className="text-xs text-white/70 font-medium">Assigned classes</p>
                </CardContent>
              </Card>
              <Card className="group hover:scale-105 transition-all duration-300 border-0 shadow-xl bg-gradient-to-br from-green-500 to-emerald-600 text-white" style={{ animationDelay: '0.1s' }}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-semibold text-white/90">Total Students</CardTitle>
                  <Users className="h-5 w-5 text-white/80" />
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="text-3xl font-bold text-white mb-1">
                    {isLoading ? (
                      <div className="flex items-center space-x-2">
                        <Loader2 className="h-6 w-6 animate-spin" />
                        <span className="text-lg">Loading</span>
                      </div>
                    ) : (
                      stats?.total_students ?? 0
                    )}
                  </div>
                  <p className="text-xs text-white/70 font-medium">Across all classes</p>
                </CardContent>
              </Card>
              <Card className="group hover:scale-105 transition-all duration-300 border-0 shadow-xl bg-gradient-to-br from-orange-500 to-red-500 text-white" style={{ animationDelay: '0.2s' }}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-semibold text-white/90">Attendance Rate</CardTitle>
                  <BarChart3 className="h-5 w-5 text-white/80" />
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="text-3xl font-bold text-white mb-1">91.5%</div>
                  <p className="text-xs text-white/70 font-medium">Overall performance</p>
                </CardContent>
              </Card>
              <Card className="group hover:scale-105 transition-all duration-300 border-0 shadow-xl bg-gradient-to-br from-purple-500 to-pink-600 text-white" style={{ animationDelay: '0.3s' }}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-semibold text-white/90">Pending Tasks</CardTitle>
                  <AlertCircle className="h-5 w-5 text-white/80" />
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="text-3xl font-bold text-white mb-1">
                    {isLoading ? (
                      <div className="flex items-center space-x-2">
                        <Loader2 className="h-6 w-6 animate-spin" />
                        <span className="text-lg">Loading</span>
                      </div>
                    ) : (
                      todayTasks.filter((task: any) => task.status === 'pending').length
                    )}
                  </div>
                  <p className="text-xs text-white/70 font-medium">Due today</p>
                </CardContent>
              </Card>
            </div>
            {/* Quick Links */}
            <div className="mt-8 grid grid-cols-1 md:grid-cols-1 gap-8 w-full">
              <Card className="border-0 shadow-lg bg-transparent w-full">
              <CardHeader className="pb-2">
                <CardTitle className="text-blue-700 dark:text-blue-300 text-lg font-bold flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-blue-500" /> Quick Access
                </CardTitle>
                <CardDescription className="text-sm text-muted-foreground">Jump to important sections</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 w-full">
                <div className="border-l-4 border-blue-500 bg-white dark:bg-slate-900 rounded-lg shadow group hover:shadow-lg transition-all duration-200 cursor-pointer border border-blue-100 dark:border-blue-900 hover:bg-blue-50 dark:hover:bg-blue-950 hover:border-blue-400 dark:hover:border-blue-400" onClick={() => setActiveTab('classes')}>
                  <div className="flex flex-col items-center py-6 px-6">
                  <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full mb-2">
                    <BookOpen className="h-8 w-8 text-blue-600" />
                  </div>
                  <span className="text-lg font-bold text-blue-700 dark:text-blue-300">My Classes</span>
                  </div>
                </div>
                <div className="border-l-4 border-green-500 bg-white dark:bg-slate-900 rounded-lg shadow group hover:shadow-lg transition-all duration-200 cursor-pointer border border-green-100 dark:border-green-900 hover:bg-green-50 dark:hover:bg-green-950 hover:border-green-400 dark:hover:border-green-400" onClick={() => setActiveTab('students')}>
                  <div className="flex flex-col items-center py-6 px-6">
                  <div className="p-3 bg-green-100 dark:bg-green-900 rounded-full mb-2">
                    <Users className="h-8 w-8 text-green-600" />
                  </div>
                  <span className="text-lg font-bold text-green-700 dark:text-green-300">Students</span>
                  </div>
                </div>
                <div className="border-l-4 border-purple-500 bg-white dark:bg-slate-900 rounded-lg shadow group hover:shadow-lg transition-all duration-200 cursor-pointer border border-purple-100 dark:border-purple-900 hover:bg-purple-50 dark:hover:bg-purple-950 hover:border-purple-400 dark:hover:border-purple-400" onClick={() => setActiveTab('tasks')}>
                  <div className="flex flex-col items-center py-6 px-6">
                  <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-full mb-2">
                    <Clock className="h-8 w-8 text-purple-600" />
                  </div>
                  <span className="text-lg font-bold text-purple-700 dark:text-purple-300">Tasks</span>
                  </div>
                </div>
                <div className="border-l-4 border-orange-500 bg-white dark:bg-slate-900 rounded-lg shadow group hover:shadow-lg transition-all duration-200 cursor-pointer border border-orange-100 dark:border-orange-900 hover:bg-orange-50 dark:hover:bg-orange-950 hover:border-orange-400 dark:hover:border-orange-400" onClick={() => setActiveTab('assignments')}>
                  <div className="flex flex-col items-center py-6 px-6">
                  <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-full mb-2">
                    <FileText className="h-8 w-8 text-orange-600" />
                  </div>
                  <span className="text-lg font-bold text-orange-700 dark:text-orange-300">Assignments</span>
                  </div>
                </div>
                <div className="border-l-4 border-indigo-500 bg-white dark:bg-slate-900 rounded-lg shadow group hover:shadow-lg transition-all duration-200 cursor-pointer border border-indigo-100 dark:border-indigo-900 hover:bg-indigo-50 dark:hover:bg-indigo-950 hover:border-indigo-400 dark:hover:border-indigo-400" onClick={() => setActiveTab('timetable')}>
                  <div className="flex flex-col items-center py-6 px-6">
                  <div className="p-3 bg-indigo-100 dark:bg-indigo-900 rounded-full mb-2">
                    <Calendar className="h-8 w-8 text-indigo-600" />
                  </div>
                  <span className="text-lg font-bold text-indigo-700 dark:text-indigo-300">Schedule</span>
                  </div>
                </div>
                </div>
              </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="classes" className="space-y-4">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-bold">My Classes</h2>
                <p className="text-muted-foreground">Manage and view details of your assigned classes</p>
              </div>
              <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
                <Plus className="h-4 w-4 mr-2" />
                Add New Class
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {classes.map((classItem) => (
                <Card key={classItem.id} className="hover:shadow-lg transition-all duration-300 border-0 shadow-md">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-xl font-bold text-blue-700 dark:text-blue-300">
                        {classItem.name.replace('Class ', 'Class ')}
                      </CardTitle>
                      <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-full">
                        <BookOpen className="h-5 w-5 text-blue-600" />
                      </div>
                    </div>
                    <CardDescription className="text-sm">
                      Grade {classItem.name.replace('Class ', '')}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                        <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                          {(() => {
                            const classGrade = classItem.name.replace('Class ', '').split('-')[0]
                            const count = students.filter(s => s.school_class === classGrade).length
                            console.log(`Class ${classItem.name}: grade=${classGrade}, students=${count}`)
                            return count
                          })()}
                        </div>
                        <div className="text-xs text-muted-foreground">Students</div>
                      </div>
                      <div className="text-center p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                        <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                          {todayTasks.filter(t => t.status === 'pending').length}
                        </div>
                        <div className="text-xs text-muted-foreground">Pending Tasks</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full px-4 py-2 rounded-lg text-black dark:text-white hover:text-black dark:hover:text-white hover:bg-blue-500 dark:hover:bg-blue-600 border border-blue-300 dark:border-blue-600"
                        onClick={() => handleViewClassDetails(classItem.id)}
                      >
                        <Eye className="h-4 w-4 mr-2" /> View Class Details
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full px-4 py-2 rounded-lg text-black dark:text-white hover:text-black dark:hover:text-white hover:bg-green-500 dark:hover:bg-green-600 border border-green-300 dark:border-green-600"
                        onClick={() => setActiveTab('students')}
                      >
                        <Users className="h-4 w-4 mr-2" /> Manage Students
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full px-4 py-2 rounded-lg text-black dark:text-white hover:text-black dark:hover:text-white hover:bg-purple-500 dark:hover:bg-purple-600 border border-purple-300 dark:border-purple-600"
                        onClick={() => setActiveTab('assignments')}
                      >
                        <FileText className="h-4 w-4 mr-2" /> View Assignments
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {classes.length === 0 && (
              <Card className="border-dashed border-2">
                <CardContent className="pt-6">
                  <div className="text-center py-8">
                    <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Classes Assigned</h3>
                    <p className="text-muted-foreground mb-4">
                      You haven't been assigned any classes yet. Contact your administrator to get class assignments.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="students" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>My Students</CardTitle>
                <CardDescription>
                  An overview of all {students.length} students in your classes.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {students.map((student) => (
                    <div key={student.user.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <Avatar>
                          <AvatarFallback>
                            {student.user.first_name?.[0]}{student.user.last_name?.[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{student.user.first_name} {student.user.last_name}</p>
                          <p className="text-sm text-muted-foreground">Class {student.school_class}</p>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => handleViewStudentDetails(student.user.id)} className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white 
    hover:bg-blue-500 dark:hover:bg-blue-600
  ">View Details</Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tasks" className="space-y-4">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-bold">Task Management</h2>
                <p className="text-muted-foreground">Manage your teaching tasks and track progress</p>
              </div>
              <Button className="bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700">
                <Plus className="h-4 w-4 mr-2" />
                Add New Task
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Today's Tasks</CardTitle>
                  <CardDescription>
                    Tasks scheduled for today ({todayTasks.length} tasks)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {todayTasks.length > 0 ? (
                      todayTasks.map((task: any) => (
                        <div key={task.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex-1">
                            <p className="font-medium">{task.title}</p>
                            <p className="text-sm text-muted-foreground">{task.description}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant={task.priority === 'urgent' ? 'destructive' : task.priority === 'high' ? 'secondary' : 'outline'}>
                                {task.priority_display}
                              </Badge>
                              <Badge variant="outline">{task.task_type_display}</Badge>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            {task.status === 'pending' && (
                              <Button size="sm" variant="outline" onClick={() => handleMarkTaskInProgress(task.id)}>
                                Start
                              </Button>
                            )}
                            {task.status !== 'completed' && (
                              <Button size="sm" variant="default" onClick={() => handleMarkTaskCompleted(task.id)}>
                                Complete
                              </Button>
                            )}
                            {task.status === 'completed' && (
                              <Badge className="bg-green-100 text-green-800">Completed</Badge>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-muted-foreground py-8">No tasks for today! 🎉</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>All Tasks</CardTitle>
                  <CardDescription>
                    Overview of all your tasks ({tasks.length} total)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {tasks.length > 0 ? (
                      tasks.map((task: any) => (
                        <div key={task.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex-1">
                            <p className="font-medium">{task.title}</p>
                            <p className="text-sm text-muted-foreground">Due: {task.due_date}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant={task.status === 'completed' ? 'default' : task.status === 'in_progress' ? 'secondary' : 'outline'}>
                                {task.status_display}
                              </Badge>
                              <Badge variant={task.priority === 'urgent' ? 'destructive' : task.priority === 'high' ? 'secondary' : 'outline'}>
                                {task.priority_display}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            {task.status === 'pending' && (
                              <Button size="sm" variant="outline" onClick={() => handleMarkTaskInProgress(task.id)}>
                                Start
                              </Button>
                            )}
                            {task.status !== 'completed' && (
                              <Button size="sm" variant="default" onClick={() => handleMarkTaskCompleted(task.id)}>
                                Complete
                              </Button>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-muted-foreground py-8">No tasks found. Create your first task!</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="assignments">
            <div className="space-y-6">
              {/* Assignment Management Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">Assignment Management</h2>
                  <p className="text-muted-foreground">Create and manage assignments for your classes</p>
                </div>
                <Button className="bg-gradient-to-r from-gradient-primary to-gradient-secondary hover:from-gradient-primary/90 hover:to-gradient-secondary/90">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Assignment
                </Button>
              </div>

              {/* Assignment Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-l-4 border-l-gradient-primary">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Total Assignments</p>
                        <p className="text-2xl font-bold">12</p>
                      </div>
                      <FileText className="h-8 w-8 text-gradient-primary" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-gradient-secondary">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Pending Submissions</p>
                        <p className="text-2xl font-bold">8</p>
                      </div>
                      <Clock className="h-8 w-8 text-gradient-secondary" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-gradient-accent">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Graded</p>
                        <p className="text-2xl font-bold">4</p>
                      </div>
                      <CheckCircle className="h-8 w-8 text-gradient-accent" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Assignment List */}
              <Card>
                <CardHeader>
                  <CardTitle>All Assignments</CardTitle>
                  <CardDescription>Manage assignments across all your classes</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Sample Assignment Items */}
                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-gradient-to-br from-gradient-primary to-gradient-secondary rounded-lg">
                            <FileText className="h-4 w-4 text-white" />
                          </div>
                          <div>
                            <h4 className="font-semibold">Mathematics Chapter 5 - Algebra</h4>
                            <p className="text-sm text-muted-foreground">Class 10-A • Due: Dec 15, 2024</p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="bg-gradient-to-r from-gradient-primary/10 to-gradient-secondary/10 text-gradient-primary">
                          15/20 Submitted
                        </Badge>
                        <Button variant="outline" size="sm" className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white 
    hover:bg-blue-500 dark:hover:bg-blue-600
  ">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button variant="outline" size="sm" className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white 
    hover:bg-blue-500 dark:hover:bg-blue-600
  ">
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-gradient-to-br from-gradient-secondary to-gradient-primary rounded-lg">
                            <FileText className="h-4 w-4 text-white" />
                          </div>
                          <div>
                            <h4 className="font-semibold">Science Lab Report - Chemical Reactions</h4>
                            <p className="text-sm text-muted-foreground">Class 9-B • Due: Dec 18, 2024</p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="bg-gradient-to-r from-gradient-secondary/10 to-gradient-primary/10 text-gradient-secondary">
                          8/25 Submitted
                        </Badge>
                        <Button variant="outline" size="sm" className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white 
    hover:bg-blue-500 dark:hover:bg-blue-600
  ">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button variant="outline" size="sm" className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white 
    hover:bg-blue-500 dark:hover:bg-blue-600
  ">
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-gradient-to-br from-gradient-accent to-gradient-primary rounded-lg">
                            <FileText className="h-4 w-4 text-white" />
                          </div>
                          <div>
                            <h4 className="font-semibold">English Literature Essay</h4>
                            <p className="text-sm text-muted-foreground">Class 10-A • Due: Dec 20, 2024</p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="bg-gradient-to-r from-gradient-accent/10 to-gradient-primary/10 text-gradient-accent">
                          12/20 Submitted
                        </Badge>
                        <Button variant="outline" size="sm" className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white 
    hover:bg-blue-500 dark:hover:bg-blue-600
  ">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button variant="outline" size="sm" className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white 
    hover:bg-blue-500 dark:hover:bg-blue-600
  ">
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Submissions */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Submissions</CardTitle>
                  <CardDescription>Latest assignment submissions from students</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback>JD</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">John Doe</p>
                          <p className="text-sm text-muted-foreground">Mathematics Chapter 5 - Algebra</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">Submitted 2h ago</Badge>
                        <Button variant="outline" size="sm" className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white 
    hover:bg-blue-500 dark:hover:bg-blue-600
  ">
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                        <Button size="sm" className="bg-gradient-to-r from-gradient-primary to-gradient-secondary">
                          Grade
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback>SM</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">Sarah Miller</p>
                          <p className="text-sm text-muted-foreground">Science Lab Report - Chemical Reactions</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">Submitted 4h ago</Badge>
                        <Button variant="outline" size="sm" className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white 
    hover:bg-blue-500 dark:hover:bg-blue-600
  ">
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                        <Button size="sm" className="bg-gradient-to-r from-gradient-primary to-gradient-secondary">
                          Grade
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback>RJ</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">Robert Johnson</p>
                          <p className="text-sm text-muted-foreground">English Literature Essay</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">Submitted 6h ago</Badge>
                        <Button variant="outline" size="sm" className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white 
    hover:bg-blue-500 dark:hover:bg-blue-600
  ">
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                        <Button size="sm" className="bg-gradient-to-r from-gradient-primary to-gradient-secondary">
                          Grade
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="leave">
            <LeaveManagement userRole="teacher" />
          </TabsContent>

          <TabsContent value="fees" className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Reimbursements</h2>
                <p className="text-muted-foreground">Request and track reimbursement approvals</p>
              </div>
              <Button className="bg-gradient-to-r from-lime-500 to-green-600 hover:from-lime-600 hover:to-green-700">
                <Plus className="h-4 w-4 mr-2" />
                Request Reimbursement
              </Button>
            </div>

            {/* Reimbursement Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className="border-l-4 border-l-blue-500">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Requested</p>
                      <p className="text-2xl font-bold text-blue-600">₹12,500</p>
                    </div>
                    <DollarSign className="h-8 w-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-orange-500">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Pending Approval</p>
                      <p className="text-2xl font-bold text-orange-600">₹3,200</p>
                    </div>
                    <Clock className="h-8 w-8 text-orange-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-green-500">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Approved</p>
                      <p className="text-2xl font-bold text-green-600">₹8,300</p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-purple-500">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Paid</p>
                      <p className="text-2xl font-bold text-purple-600">₹6,800</p>
                    </div>
                    <Send className="h-8 w-8 text-purple-500" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Reimbursement Requests */}
            <Card>
              <CardHeader>
                <CardTitle>My Reimbursement Requests</CardTitle>
                <CardDescription>Track the status of your reimbursement requests</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Sample reimbursement items */}
                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full">
                        <DollarSign className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-medium">Travel Expenses - Educational Conference</p>
                        <p className="text-sm text-muted-foreground">Delhi Conference • ₹2,500</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">Approved</Badge>
                          <Badge variant="outline" className="text-xs">Submitted 3 days ago</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="px-4 py-2 rounded-lg text-black dark:text-white hover:text-black dark:hover:text-white hover:bg-blue-500 dark:hover:bg-blue-600">
                        <Eye className="h-4 w-4 mr-1" />
                        View Details
                      </Button>
                      <Badge className="bg-green-100 text-green-800">Paid</Badge>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-full">
                        <BookOpen className="h-5 w-5 text-orange-600" />
                      </div>
                      <div>
                        <p className="font-medium">Teaching Materials Purchase</p>
                        <p className="text-sm text-muted-foreground">Stationery and Books • ₹1,200</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="secondary" className="text-xs bg-orange-100 text-orange-800">Pending</Badge>
                          <Badge variant="outline" className="text-xs">Submitted 1 day ago</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="px-4 py-2 rounded-lg text-black dark:text-white hover:text-black dark:hover:text-white hover:bg-blue-500 dark:hover:bg-blue-600">
                        <Eye className="h-4 w-4 mr-1" />
                        View Details
                      </Button>
                      <Badge className="bg-orange-100 text-orange-800">In Review</Badge>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-full">
                        <Calendar className="h-5 w-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-medium">Professional Development Course</p>
                        <p className="text-sm text-muted-foreground">Online Certification • ₹3,500</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">Approved</Badge>
                          <Badge variant="outline" className="text-xs">Submitted 5 days ago</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="px-4 py-2 rounded-lg text-black dark:text-white hover:text-black dark:hover:text-white hover:bg-blue-500 dark:hover:bg-blue-600">
                        <Eye className="h-4 w-4 mr-1" />
                        View Details
                      </Button>
                      <Badge className="bg-blue-100 text-blue-800">Processing</Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Reimbursement Types */}
            <Card>
              <CardHeader>
                <CardTitle>Available Reimbursement Types</CardTitle>
                <CardDescription>Types of expenses you can claim reimbursement for</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                        <DollarSign className="h-4 w-4 text-blue-600" />
                      </div>
                      <h4 className="font-semibold">Travel Expenses</h4>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">Expenses for travel related to school activities</p>
                    <Badge variant="outline">Max: ₹5,000</Badge>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                        <BookOpen className="h-4 w-4 text-green-600" />
                      </div>
                      <h4 className="font-semibold">Stationery</h4>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">Teaching materials and stationery purchases</p>
                    <Badge variant="outline">Max: ₹2,000</Badge>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                        <Calendar className="h-4 w-4 text-purple-600" />
                      </div>
                      <h4 className="font-semibold">Professional Development</h4>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">Courses, workshops, and certifications</p>
                    <Badge variant="outline">Max: ₹10,000</Badge>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 bg-red-100 dark:bg-red-900 rounded-lg">
                        <Heart className="h-4 w-4 text-red-600" />
                      </div>
                      <h4 className="font-semibold">Medical Expenses</h4>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">Medical checkups and health-related costs</p>
                    <Badge variant="outline">Max: ₹15,000</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="timetable">
            <TimetableManagement userRole="teacher" />
          </TabsContent>

          <TabsContent value="grades" className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Grade Management</h2>
                <p className="text-muted-foreground">Review and grade student assignments and submissions</p>
              </div>
              <Button className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700">
                <CheckCircle className="h-4 w-4 mr-2" />
                Quick Grade All
              </Button>
            </div>

            {/* Grade Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className="border-l-4 border-l-blue-500">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Pending Grades</p>
                      <p className="text-2xl font-bold text-blue-600">24</p>
                    </div>
                    <Clock className="h-8 w-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-green-500">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Graded Today</p>
                      <p className="text-2xl font-bold text-green-600">8</p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-orange-500">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Average Grade</p>
                      <p className="text-2xl font-bold text-orange-600">85%</p>
                    </div>
                    <BarChart3 className="h-8 w-8 text-orange-500" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-purple-500">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Late Submissions</p>
                      <p className="text-2xl font-bold text-purple-600">3</p>
                    </div>
                    <AlertCircle className="h-8 w-8 text-purple-500" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Submissions to Grade */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Submissions</CardTitle>
                <CardDescription>Latest assignment submissions awaiting your grading</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Sample submission items */}
                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>JD</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">John Doe</p>
                        <p className="text-sm text-muted-foreground">Mathematics Chapter 5 - Algebra</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">Submitted 2h ago</Badge>
                          <Badge variant="secondary" className="text-xs bg-orange-100 text-orange-800">Pending</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="px-4 py-2 rounded-lg text-black dark:text-white hover:text-black dark:hover:text-white hover:bg-blue-500 dark:hover:bg-blue-600">
                        <Download className="h-4 w-4 mr-1" />
                        Download
                      </Button>
                      <Button size="sm" className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700">
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Grade
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>SM</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">Sarah Miller</p>
                        <p className="text-sm text-muted-foreground">Science Lab Report - Chemical Reactions</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">Submitted 4h ago</Badge>
                          <Badge variant="secondary" className="text-xs bg-red-100 text-red-800">Late</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="px-4 py-2 rounded-lg text-black dark:text-white hover:text-black dark:hover:text-white hover:bg-blue-500 dark:hover:bg-blue-600">
                        <Download className="h-4 w-4 mr-1" />
                        Download
                      </Button>
                      <Button size="sm" className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700">
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Grade
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>RJ</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">Robert Johnson</p>
                        <p className="text-sm text-muted-foreground">English Literature Essay</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">Submitted 6h ago</Badge>
                          <Badge variant="secondary" className="text-xs bg-orange-100 text-orange-800">Pending</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="px-4 py-2 rounded-lg text-black dark:text-white hover:text-black dark:hover:text-white hover:bg-blue-500 dark:hover:bg-blue-600">
                        <Download className="h-4 w-4 mr-1" />
                        Download
                      </Button>
                      <Button size="sm" className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700">
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Grade
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Class Details Modal */}
      <Dialog open={showClassDetailsModal} onOpenChange={handleCloseClassDetailsModal}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-2xl">
              <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
                <BookOpen className="h-6 w-6 text-white" />
              </div>
              {selectedClass?.name} - Class Details
            </DialogTitle>
            <DialogDescription>
              Comprehensive overview of class performance, students, and key metrics
            </DialogDescription>
          </DialogHeader>

          {selectedClass && (
            <div className="space-y-6">
              {/* Class Overview Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="border-l-4 border-l-blue-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Total Students</p>
                        <p className="text-2xl font-bold text-blue-600">{(selectedClass as any).total_students || 0}</p>
                      </div>
                      <Users className="h-8 w-8 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-green-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Attendance Rate</p>
                        <p className="text-2xl font-bold text-green-600">{(selectedClass as any).attendance_rate || 85}%</p>
                      </div>
                      <CheckCircle className="h-8 w-8 text-green-500" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-purple-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Average GPA</p>
                        <p className="text-2xl font-bold text-purple-600">{(selectedClass as any).average_gpa || 3.5}</p>
                      </div>
                      <Award className="h-8 w-8 text-purple-500" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-orange-500">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Grade Level</p>
                        <p className="text-2xl font-bold text-orange-600">{selectedClass.name.replace('Class ', '')}</p>
                      </div>
                      <GraduationCap className="h-8 w-8 text-orange-500" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Class Information */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="h-5 w-5 text-blue-500" />
                      Class Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Class Name</p>
                        <p className="font-semibold">{selectedClass.name}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Grade Level</p>
                        <p className="font-semibold">Grade {selectedClass.name.replace('Class ', '')}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Total Students</p>
                        <p className="font-semibold">
                          {(selectedClass as any).total_students || 0}
                          <span className="text-xs text-muted-foreground ml-1">
                            (calculated)
                          </span>
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Class Teacher</p>
                        <p className="font-semibold">
                          {(selectedClass as any).teacher?.first_name && (selectedClass as any).teacher?.last_name
                            ? `${(selectedClass as any).teacher.first_name} ${(selectedClass as any).teacher.last_name}`
                            : 'You'}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-green-500" />
                      Performance Metrics
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Attendance Rate</span>
                        <div className="flex items-center gap-2">
                          <Progress value={(selectedClass as any).attendance_rate || 85} className="w-20" />
                          <span className="text-sm font-semibold">{(selectedClass as any).attendance_rate || 85}%</span>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Average GPA</span>
                        <span className="text-sm font-semibold">{(selectedClass as any).average_gpa || 3.5}/4.0</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Assignment Completion</span>
                        <span className="text-sm font-semibold">78%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Test Performance</span>
                        <span className="text-sm font-semibold">82%</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Students List */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-purple-500" />
                    Students in {selectedClass.name}
                  </CardTitle>
                  <CardDescription>
                    {(selectedClass as any).total_students || 0} students enrolled
                    <span className="text-xs text-muted-foreground block mt-1">
                      Debug: Total students in system: {students.length} |
                      Filtered by grade: {(() => {
                        const classGrade = selectedClass.name.replace('Class ', '').split('-')[0]
                        return students.filter(s => s.school_class === classGrade).length
                      })()}
                    </span>
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 max-h-60 overflow-y-auto">
                    {students
                      .filter(student => {
                        const classGrade = selectedClass.name.replace('Class ', '').split('-')[0]
                        return student.school_class === classGrade
                      })
                      .map((student) => (
                        <div key={student.user.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback>
                                {student.user.first_name?.[0]}{student.user.last_name?.[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{student.user.first_name} {student.user.last_name}</p>
                              <p className="text-sm text-muted-foreground">ID: {student.user.id}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="bg-green-100 text-green-800">
                              Active
                            </Badge>
                            <Button variant="outline" size="sm" onClick={() => handleViewStudentDetails(student.user.id)}>
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                          </div>
                        </div>
                      ))}
                    {students.filter(student => student.school_class === selectedClass.name.replace('Class ', '')).length === 0 && (
                      <div className="text-center py-8 text-muted-foreground">
                        <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>No students found in this class</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    // Generate and download class report
                    const reportData = [
                      ["Class Report"],
                      ["School: Springfield High School"],
                      ["Generated: " + new Date().toLocaleDateString()],
                      [""],
                      ["Class Information"],
                      ["Name", selectedClass.name],
                      ["Grade Level", selectedClass.name.replace('Class ', '')],
                      ["Total Students", (selectedClass as any).total_students || 0],
                      ["Class Teacher", (selectedClass as any).teacher?.first_name && (selectedClass as any).teacher?.last_name
                        ? `${(selectedClass as any).teacher.first_name} ${(selectedClass as any).teacher.last_name}`
                        : 'You'],
                      ["Attendance Rate", `${(selectedClass as any).attendance_rate || 85}%`],
                      ["Average GPA", (selectedClass as any).average_gpa || 3.5],
                      [""],
                      ["Students List"],
                      ["Name", "Status"],
                      ...students
                        .filter(student => {
                          const classGrade = selectedClass.name.replace('Class ', '').split('-')[0]
                          return student.school_class === classGrade
                        })
                        .map(student => [student.user.first_name + ' ' + student.user.last_name, 'Active']),
                      [""],
                      ["Generated by School Management System"]
                    ]

                    const wb = XLSX.utils.book_new()
                    const ws = XLSX.utils.aoa_to_sheet(reportData)
                    ws['!cols'] = [
                      { wch: 25 }, { wch: 15 }
                    ]
                    XLSX.utils.book_append_sheet(wb, ws, "Class Report")
                    XLSX.writeFile(wb, `Class_${selectedClass.name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '')}_Report_${new Date().toISOString().split('T')[0]}.xlsx`)

                    toast({
                      title: "Report Generated",
                      description: `Class report for ${selectedClass.name} downloaded successfully`
                    })
                  }}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export Class Report
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    // Close modal and navigate to timetable tab
                    setShowClassDetailsModal(false)
                    setActiveTab('timetable')
                    toast({
                      title: "Navigating to Schedule",
                      description: `Viewing schedule for ${selectedClass.name}`
                    })
                  }}
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  View Schedule
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    // Close modal and navigate to assignments tab
                    setShowClassDetailsModal(false)
                    setActiveTab('assignments')
                    toast({
                      title: "Navigating to Assignments",
                      description: `Managing assignments for ${selectedClass.name}`
                    })
                  }}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Manage Assignments
                </Button>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={handleCloseClassDetailsModal}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}