"use client";
import { useState, useEffect, useMemo, memo } from "react"
import { useAuth } from "@/lib/auth-context"
import { api, apiClient } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
  Settings,
  Download,
  Eye,
  Calendar,
  GraduationCap,
  TrendingUp,
  Bell,
  User,
  MessageSquare,
  Library,
} from "lucide-react"
import { LeaveManagement } from "./leave-management"
import { TimetableManagement } from "./timetable-management"
import { FeesManagement } from "./fees-management"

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

interface StudentStats {
  attendanceRate: number
  currentGPA: number
  completedAssignments: number
  totalAssignments: number
  upcomingDeadlines: number
  currentGrade: string
}

export const StudentDashboard = memo(function StudentDashboard() {
  const { user: currentUser } = useAuth()
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState("notifications")


  const handleViewClassDetails = async (classId: number) => {
    try {
      const response = await api.classes.details(classId)
      if (response.success) {
        const data = response.data as any
        toast({
          title: "Class Details",
          description: `Class has ${data.total_students} students taught by ${data.teacher?.first_name || 'Unknown'}`,
        })
      } else {
        throw new Error(response.message)
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load class details.",
      })
    }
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

  // --- State for Live API Data ---
  const [stats, setStats] = useState<StudentStats | null>(null)
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [students, setStudents] = useState<StudentFromAPI[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Memoize expensive calculations
  const pendingAssignments = useMemo(() => {
    return (stats?.totalAssignments ?? 0) - (stats?.completedAssignments ?? 0)
  }, [stats?.totalAssignments, stats?.completedAssignments])

  const completionRate = useMemo(() => {
    if (!stats?.totalAssignments) return 0
    return Math.round(((stats.completedAssignments ?? 0) / stats.totalAssignments) * 100)
  }, [stats?.completedAssignments, stats?.totalAssignments])

  useEffect(() => {
    if (!currentUser) {
      setIsLoading(false)
      return
    }

    const fetchStudentData = async () => {
      setIsLoading(true)
      setError(null)
      try {
        // Fetch all required data in parallel for performance
        const [classesRes, studentsRes] = await Promise.all([
          api.classes.list(),
          api.students.list(),
        ])

        if (classesRes.success && Array.isArray(classesRes.data)) {
          setClasses(classesRes.data)
        } else {
          throw new Error(classesRes.message || "Failed to fetch classes.")
        }

        if (studentsRes.success && Array.isArray(studentsRes.data)) {
          setStudents(studentsRes.data)
        } else {
          // It's possible a student has no classmates yet, so don't throw an error, just warn.
          console.warn(studentsRes.message || "Could not fetch students.")
          setStudents([])
        }

        // Set default stats for student
        setStats({
          attendanceRate: 95,
          currentGPA: 3.7,
          completedAssignments: 28,
          totalAssignments: 32,
          upcomingDeadlines: 5,
          currentGrade: "A-"
        })
      } catch (err: any) {
        setError(err.message || "An unexpected error occurred while loading your dashboard.")
        console.error(err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchStudentData()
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
    <div className="flex flex-row gap-6">
      {/* Left Sidebar for Student Tools */}
      <aside className="w-64 flex-shrink-0 animate-slide-up">
        <Card className="h-full backdrop-blur-sm bg-white/90 dark:bg-slate-800/90 border border-white/60 dark:border-slate-200/20 shadow-xl">
          <CardHeader className="pb-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-slate-800 dark:to-slate-700 rounded-t-lg">
            <CardTitle className="text-lg font-semibold flex items-center gap-3 text-foreground">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg">
                <GraduationCap className="h-5 w-5 text-white" />
              </div>
              Student Tools
            </CardTitle>
            <CardDescription className="text-sm font-medium">
              Academic Management
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-2">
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
                onClick={() => setActiveTab("dashboard")}
              >
                <BarChart3 className="h-4 w-4 text-blue-600" />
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
                <span className="text-sm font-medium">Classmates</span>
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
                onClick={() => setActiveTab("assignments")}
              >
                <FileText className="h-4 w-4 text-purple-600" />
                <span className="text-sm font-medium">Assignments</span>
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
                onClick={() => setActiveTab("fees")}
              >
                <BookOpen className="h-4 w-4 text-orange-600" />
                <span className="text-sm font-medium">My Fees</span>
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
                <Clock className="h-4 w-4 text-red-600" />
                <span className="text-sm font-medium">Leave</span>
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
                           hover:bg-gradient-to-r hover:from-teal-50 hover:to-cyan-50
                           dark:hover:from-teal-900/20 dark:hover:to-cyan-900/20
                           transition-all duration-300 border-2
                           hover:border-teal-300 dark:hover:border-teal-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("grades")}
              >
                <TrendingUp className="h-4 w-4 text-teal-600" />
                <span className="text-sm font-medium">Grades</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-yellow-50 hover:to-orange-50
                           dark:hover:from-yellow-900/20 dark:hover:to-orange-900/20
                           transition-all duration-300 border-2
                           hover:border-yellow-300 dark:hover:border-yellow-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("notifications")}
              >
                <Bell className="h-4 w-4 text-yellow-600" />
                <span className="text-sm font-medium">Notifications</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-purple-50 hover:to-violet-50
                           dark:hover:from-purple-900/20 dark:hover:to-violet-900/20
                           transition-all duration-300 border-2
                           hover:border-purple-300 dark:hover:border-purple-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("profile")}
              >
                <User className="h-4 w-4 text-purple-600" />
                <span className="text-sm font-medium">Profile</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-pink-50 hover:to-rose-50
                           dark:hover:from-pink-900/20 dark:hover:to-rose-900/20
                           transition-all duration-300 border-2
                           hover:border-pink-300 dark:hover:border-pink-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("messages")}
              >
                <MessageSquare className="h-4 w-4 text-pink-600" />
                <span className="text-sm font-medium">Messages</span>
              </Button>

              <Button
                variant="outline"
                className="w-full h-12 flex items-center gap-3 justify-start
                           m-2
                           bg-white/10 dark:bg-white/5
                           hover:bg-gradient-to-r hover:from-emerald-50 hover:to-green-50
                           dark:hover:from-emerald-900/20 dark:hover:to-green-900/20
                           transition-all duration-300 border-2
                           hover:border-emerald-300 dark:hover:border-emerald-600
                           font-medium text-black dark:text-white hover:text-black"
                onClick={() => setActiveTab("library")}
              >
                <Library className="h-4 w-4 text-emerald-600" />
                <span className="text-sm font-medium">Library</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 space-y-6">
        {/* Notification Alert Banner */}
        <div className="w-full">
          <div className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-500 rounded-full">
                  <Bell className="h-4 w-4 text-white" />
                </div>
                <div>
                  <h4 className="font-semibold text-yellow-800 dark:text-yellow-200">You have 3 unread notifications</h4>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">Check your notifications for important updates</p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveTab("notifications")}
                className="border-yellow-300 text-yellow-700 hover:bg-yellow-100 dark:border-yellow-600 dark:text-yellow-300 dark:hover:bg-yellow-900/30"
              >
                View Notifications
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6 animate-slide-up" style={{ animationDelay: '0.6s' }}>
          <TabsContent value="overview" className="space-y-4">
            {/* Stats Overview - Only visible in this tab */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-fade-in">
              <Card className="group hover:scale-105 transition-all duration-300 border-0 shadow-xl bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-semibold text-white/90">Current GPA</CardTitle>
                  <BarChart3 className="h-5 w-5 text-white/80" />
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="text-3xl font-bold text-white mb-1">
                    {isLoading ? (
                      <div className="flex items-center space-x-2">
                        <Loader2 className="h-6 w-6 animate-spin" />
                        <span className="text-lg">Loading</span>
                      </div>
                    ) : (
                      stats?.currentGPA ?? 0
                    )}
                  </div>
                  <p className="text-xs text-white/70 font-medium">Grade: {stats?.currentGrade ?? "N/A"}</p>
                </CardContent>
              </Card>
              <Card className="group hover:scale-105 transition-all duration-300 border-0 shadow-xl bg-gradient-to-br from-green-500 to-emerald-600 text-white" style={{ animationDelay: '0.1s' }}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-semibold text-white/90">Attendance</CardTitle>
                  <CheckCircle className="h-5 w-5 text-white/80" />
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="text-3xl font-bold text-white mb-1">
                    {isLoading ? (
                      <div className="flex items-center space-x-2">
                        <Loader2 className="h-6 w-6 animate-spin" />
                        <span className="text-lg">Loading</span>
                      </div>
                    ) : (
                      `${stats?.attendanceRate ?? 0}%`
                    )}
                  </div>
                  <p className="text-xs text-white/70 font-medium">Overall rate</p>
                </CardContent>
              </Card>
              <Card className="group hover:scale-105 transition-all duration-300 border-0 shadow-xl bg-gradient-to-br from-orange-500 to-red-500 text-white" style={{ animationDelay: '0.2s' }}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-semibold text-white/90">Assignments</CardTitle>
                  <FileText className="h-5 w-5 text-white/80" />
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="text-3xl font-bold text-white mb-1">
                    {isLoading ? (
                      <div className="flex items-center space-x-2">
                        <Loader2 className="h-6 w-6 animate-spin" />
                        <span className="text-lg">Loading</span>
                      </div>
                    ) : (
                      `${stats?.completedAssignments ?? 0}/${stats?.totalAssignments ?? 0}`
                    )}
                  </div>
                  <p className="text-xs text-white/70 font-medium">Completion rate</p>
                </CardContent>
              </Card>
              <Card className="group hover:scale-105 transition-all duration-300 border-0 shadow-xl bg-gradient-to-br from-purple-500 to-pink-600 text-white" style={{ animationDelay: '0.3s' }}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="text-sm font-semibold text-white/90">Upcoming</CardTitle>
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
                      stats?.upcomingDeadlines ?? 0
                    )}
                  </div>
                  <p className="text-xs text-white/70 font-medium">Deadlines this week</p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="classes" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {classes.map((classItem) => (
                <Card key={classItem.id}>
                  <CardHeader>
                    <CardTitle className="text-lg">{classItem.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Button size="sm" variant="outline" className="w-full px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white
    hover:bg-blue-500 dark:hover:bg-blue-600"
     onClick={() => handleViewClassDetails(classItem.id)}>
                        <FileText className="h-4 w-4 mr-2" /> View Class Details
                      </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="students" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>My Classmates</CardTitle>
                <CardDescription>
                  An overview of all {students.length} students in your class.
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

          <TabsContent value="assignments">
            <div className="space-y-6">
              {/* Assignment Management Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">My Assignments</h2>
                  <p className="text-muted-foreground">View and manage your assignments</p>
                </div>
              </div>

              {/* Assignment Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-l-4 border-l-gradient-primary">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Total Assignments</p>
                        <p className="text-2xl font-bold">{stats?.totalAssignments ?? 0}</p>
                      </div>
                      <FileText className="h-8 w-8 text-gradient-primary" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-gradient-secondary">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Completed</p>
                        <p className="text-2xl font-bold">{stats?.completedAssignments ?? 0}</p>
                      </div>
                      <CheckCircle className="h-8 w-8 text-gradient-secondary" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-gradient-accent">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Pending</p>
                        <p className="text-2xl font-bold">{pendingAssignments}</p>
                      </div>
                      <Clock className="h-8 w-8 text-gradient-accent" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Assignment List */}
              <Card>
                <CardHeader>
                  <CardTitle>All Assignments</CardTitle>
                  <CardDescription>View all your assignments and their status</CardDescription>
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
                          Completed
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
                          Pending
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
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="fees">
            <FeesManagement userRole="student" />
          </TabsContent>

          <TabsContent value="leave">
            <LeaveManagement userRole="student" />
          </TabsContent>

          <TabsContent value="timetable">
            <TimetableManagement userRole="student" />
          </TabsContent>

          <TabsContent value="grades" className="space-y-4">
            <div className="space-y-6">
              {/* Grades Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">Grades / Progress Reports</h2>
                  <p className="text-muted-foreground">View your academic performance across all subjects</p>
                </div>
              </div>

              {/* Overall GPA Card */}
              <Card className="border-l-4 border-l-gradient-primary">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Overall GPA</p>
                      <p className="text-3xl font-bold">{stats?.currentGPA ?? 0}</p>
                      <p className="text-sm text-muted-foreground">Grade: {stats?.currentGrade ?? "N/A"}</p>
                    </div>
                    <TrendingUp className="h-12 w-12 text-gradient-primary" />
                  </div>
                </CardContent>
              </Card>

              {/* Grades List */}
              <Card>
                <CardHeader>
                  <CardTitle>Subject Grades</CardTitle>
                  <CardDescription>Your performance in each subject</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Sample Grade Items */}
                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-gradient-primary to-gradient-secondary rounded-lg">
                          <BookOpen className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold">Mathematics</h4>
                          <p className="text-sm text-muted-foreground">Assignment: Algebra Quiz</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary" className="bg-gradient-to-r from-gradient-primary/10 to-gradient-secondary/10 text-gradient-primary">
                          95%
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">Graded: Dec 10, 2024</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-gradient-secondary to-gradient-primary rounded-lg">
                          <BookOpen className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold">Science</h4>
                          <p className="text-sm text-muted-foreground">Assignment: Lab Report</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary" className="bg-gradient-to-r from-gradient-secondary/10 to-gradient-primary/10 text-gradient-secondary">
                          88%
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">Graded: Dec 8, 2024</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-gradient-accent to-gradient-primary rounded-lg">
                          <BookOpen className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold">English</h4>
                          <p className="text-sm text-muted-foreground">Assignment: Essay</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary" className="bg-gradient-to-r from-gradient-accent/10 to-gradient-primary/10 text-gradient-accent">
                          92%
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">Graded: Dec 5, 2024</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-4">
            <div className="space-y-6">
              {/* Notifications Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">Notifications / Announcements</h2>
                  <p className="text-muted-foreground">Stay updated with school announcements and alerts</p>
                </div>
              </div>

              {/* Notifications List */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Notifications</CardTitle>
                  <CardDescription>All your notifications and announcements</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Sample Notification Items */}
                    <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="p-2 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-lg">
                        <Bell className="h-4 w-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold">School Holiday Notice</h4>
                          <Badge variant="secondary" className="bg-red-100 text-red-800">Important</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          School will be closed on December 25th for Christmas holiday. Classes resume on January 2nd.
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">Posted: Dec 15, 2024</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg">
                        <Bell className="h-4 w-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold">Exam Schedule Update</h4>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">Academic</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Final exams for Semester 1 have been rescheduled. Check your timetable for updated dates.
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">Posted: Dec 12, 2024</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg">
                        <Bell className="h-4 w-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold">Fee Payment Reminder</h4>
                          <Badge variant="secondary" className="bg-green-100 text-green-800">Finance</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Your tuition fee payment of ₹5,000 is due by December 31st. Please make payment to avoid late fees.
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">Posted: Dec 10, 2024</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="profile" className="space-y-4">
            <div className="space-y-6">
              {/* Profile Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">Profile / Account Settings</h2>
                  <p className="text-muted-foreground">Manage your personal information and account preferences</p>
                </div>
              </div>

              {/* Profile Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Personal Information</CardTitle>
                  <CardDescription>Update your profile details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">First Name</label>
                      <input
                        type="text"
                        defaultValue={currentUser?.first_name || ""}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        placeholder="Enter your first name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Last Name</label>
                      <input
                        type="text"
                        defaultValue={currentUser?.last_name || ""}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        placeholder="Enter your last name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Email</label>
                      <input
                        type="email"
                        defaultValue={currentUser?.email || ""}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        placeholder="Enter your email"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Phone</label>
                      <input
                        type="tel"
                        className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        placeholder="Enter your phone number"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 pt-4">
                    <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
                      <Edit className="h-4 w-4 mr-2" />
                      Update Profile
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Account Settings */}
              <Card>
                <CardHeader>
                  <CardTitle>Account Settings</CardTitle>
                  <CardDescription>Manage your account security and preferences</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Current Password</label>
                    <input
                      type="password"
                      className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      placeholder="Enter current password"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">New Password</label>
                    <input
                      type="password"
                      className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      placeholder="Enter new password"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Confirm New Password</label>
                    <input
                      type="password"
                      className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      placeholder="Confirm new password"
                    />
                  </div>
                  <div className="flex gap-2 pt-4">
                    <Button className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700">
                      <Settings className="h-4 w-4 mr-2" />
                      Change Password
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="messages" className="space-y-4">
            <div className="space-y-6">
              {/* Messages Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">Messages / Communication</h2>
                  <p className="text-muted-foreground">Communicate with teachers and classmates</p>
                </div>
                <Button className="bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700">
                  <Plus className="h-4 w-4 mr-2" />
                  New Message
                </Button>
              </div>

              {/* Messages List */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Messages</CardTitle>
                  <CardDescription>Your conversations and communications</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Sample Message Items */}
                    <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <Avatar>
                        <AvatarFallback>MT</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold">Mr. Thompson (Mathematics Teacher)</h4>
                          <span className="text-xs text-muted-foreground">2 hours ago</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Regarding your recent assignment submission. Please review the feedback I provided.
                        </p>
                        <div className="flex gap-2 mt-2">
                          <Button variant="outline" size="sm">
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                          <Button variant="outline" size="sm">
                            <Send className="h-3 w-3 mr-1" />
                            Reply
                          </Button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <Avatar>
                        <AvatarFallback>SD</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold">Sarah Davis (Classmate)</h4>
                          <span className="text-xs text-muted-foreground">1 day ago</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Hey! Did you finish the group project? We need to submit it by tomorrow.
                        </p>
                        <div className="flex gap-2 mt-2">
                          <Button variant="outline" size="sm">
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                          <Button variant="outline" size="sm">
                            <Send className="h-3 w-3 mr-1" />
                            Reply
                          </Button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <Avatar>
                        <AvatarFallback>PL</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold">Principal Lee</h4>
                          <span className="text-xs text-muted-foreground">3 days ago</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Congratulations on your excellent performance in the recent exams. Keep up the good work!
                        </p>
                        <div className="flex gap-2 mt-2">
                          <Button variant="outline" size="sm">
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                          <Button variant="outline" size="sm">
                            <Send className="h-3 w-3 mr-1" />
                            Reply
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="library" className="space-y-4">
            <div className="space-y-6">
              {/* Library Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">Library</h2>
                  <p className="text-muted-foreground">Access library resources and manage borrowed books</p>
                </div>
              </div>

              {/* Library Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-l-4 border-l-gradient-primary">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Books Borrowed</p>
                        <p className="text-2xl font-bold">3</p>
                      </div>
                      <Library className="h-8 w-8 text-gradient-primary" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-gradient-secondary">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Due Soon</p>
                        <p className="text-2xl font-bold">1</p>
                      </div>
                      <AlertCircle className="h-8 w-8 text-gradient-secondary" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-gradient-accent">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">Overdue</p>
                        <p className="text-2xl font-bold">0</p>
                      </div>
                      <Clock className="h-8 w-8 text-gradient-accent" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Borrowed Books */}
              <Card>
                <CardHeader>
                  <CardTitle>My Borrowed Books</CardTitle>
                  <CardDescription>Books currently borrowed from the library</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Sample Book Items */}
                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-emerald-500 to-green-500 rounded-lg">
                          <BookOpen className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold">Advanced Mathematics</h4>
                          <p className="text-sm text-muted-foreground">Author: John Smith</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Due: Dec 20, 2024</Badge>
                        <p className="text-xs text-muted-foreground mt-1">Borrowed: Dec 6, 2024</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg">
                          <BookOpen className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold">Chemistry Fundamentals</h4>
                          <p className="text-sm text-muted-foreground">Author: Jane Doe</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary" className="bg-green-100 text-green-800">Due: Jan 5, 2025</Badge>
                        <p className="text-xs text-muted-foreground mt-1">Borrowed: Nov 20, 2024</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-purple-500 to-violet-500 rounded-lg">
                          <BookOpen className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold">English Literature</h4>
                          <p className="text-sm text-muted-foreground">Author: Robert Johnson</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary" className="bg-green-100 text-green-800">Due: Jan 10, 2025</Badge>
                        <p className="text-xs text-muted-foreground mt-1">Borrowed: Nov 25, 2024</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Library Catalog Link */}
              <Card>
                <CardHeader>
                  <CardTitle>Library Catalog</CardTitle>
                  <CardDescription>Browse and search for books in our library</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700">
                    <Library className="h-4 w-4 mr-2" />
                    Open Library Catalog
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="add-student" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Add Classmate</CardTitle>
                <CardDescription>
                  Connect with other students in your class or school
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">First Name</label>
                    <input
                      type="text"
                      className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      placeholder="Enter classmate's first name"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Last Name</label>
                    <input
                      type="text"
                      className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      placeholder="Enter classmate's last name"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email</label>
                    <input
                      type="email"
                      className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      placeholder="Enter classmate's email"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Class</label>
                    <select className="w-full p-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                      <option value="">Select Class</option>
                      {classes.map((cls) => (
                        <option key={cls.id} value={cls.name}>{cls.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex gap-2 pt-4">
                  <Button className="bg-gradient-to-r from-cyan-500 to-teal-600 hover:from-cyan-600 hover:to-teal-700">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Classmate
                  </Button>
                  <Button variant="outline">
                    Search Existing Students
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Connections</CardTitle>
                <CardDescription>Your recently added classmates</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>JD</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">John Doe</p>
                        <p className="text-sm text-muted-foreground">Class 10-A</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      Connected
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>SM</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">Sarah Miller</p>
                        <p className="text-sm text-muted-foreground">Class 10-A</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      Connected
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
})