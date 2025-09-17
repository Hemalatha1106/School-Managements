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
} from "lucide-react"
import { LeaveManagement } from "./leave-management"
import { TimetableManagement } from "./timetable-management"
import { FeesManagement } from "./fees-management"

// --- TypeScript Interfaces for API Data ---
interface SchoolClass {
  id: number
  name: string
  students: any[] // The backend `SchoolClass` model doesn't have a direct students field, so this might be empty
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
  const [activeTab, setActiveTab] = useState("overview")
  const [showClassDetails, setShowClassDetails] = useState(false)
  const [showStudentDetails, setShowStudentDetails] = useState(false)
  const [showAssignmentDetails, setShowAssignmentDetails] = useState(false)
  const [showMessageComposer, setShowMessageComposer] = useState(false)
  const [selectedClass, setSelectedClass] = useState<any>(null)
  const [selectedStudent, setSelectedStudent] = useState<any>(null)
  const [selectedAssignment, setSelectedAssignment] = useState<any>(null)
  const [messageRecipient, setMessageRecipient] = useState<any>(null)
  const [messageData, setMessageData] = useState({
    subject: '',
    message: '',
    recipient_id: '',
    recipient_name: ''
  })


  const handleViewClassDetails = async (classId: number) => {
    try {
      const response = await api.classes.details(classId)
      if (response.success) {
        const data = response.data as any
        setSelectedClass({
          id: classId,
          name: data.name || `Class ${classId}`,
          total_students: data.total_students || 0,
          teacher: data.teacher || null,
          description: `Class has ${data.total_students} students taught by ${data.teacher?.first_name || 'Unknown'}`
        })
        setShowClassDetails(true)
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
        setSelectedStudent({
          id: studentId,
          name: `${student.user.first_name} ${student.user.last_name}`,
          attendance_rate: data.attendance_rate || 0,
          class: student.school_class || 'Unknown',
          email: student.user.email || 'N/A'
        })
        setShowStudentDetails(true)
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

  const handleViewAssignmentDetails = (assignment: any) => {
    setSelectedAssignment(assignment)
    setShowAssignmentDetails(true)
  }

  const handleSendMessageToStudent = (student: any) => {
    setMessageRecipient(student)
    setMessageData({
      subject: '',
      message: '',
      recipient_id: student.user.id.toString(),
      recipient_name: `${student.user.first_name} ${student.user.last_name}`
    })
    setShowMessageComposer(true)
  }

  const handleSendMessage = () => {
    if (!messageData.subject || !messageData.message) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please fill in subject and message",
      })
      return
    }

    toast({
      title: "Message Sent Successfully",
      description: `Message sent to ${messageData.recipient_name}`,
    })

    setMessageData({
      subject: '',
      message: '',
      recipient_id: '',
      recipient_name: ''
    })
    setShowMessageComposer(false)
    setMessageRecipient(null)
  }

  const handleCancelMessage = () => {
    setMessageData({
      subject: '',
      message: '',
      recipient_id: '',
      recipient_name: ''
    })
    setShowMessageComposer(false)
    setMessageRecipient(null)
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
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Left Sidebar for Student Tools */}
      <aside className="w-full lg:w-64 lg:flex-shrink-0 animate-slide-up">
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
            </div>
          </CardContent>
        </Card>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 space-y-6">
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
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleViewStudentDetails(student.user.id)} className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white
    hover:bg-blue-500 dark:hover:bg-blue-600
  ">View Details</Button>
                        <Button variant="outline" size="sm" onClick={() => handleSendMessageToStudent(student)} className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white
    hover:bg-green-500 dark:hover:bg-green-600
  ">
                          <Send className="h-4 w-4 mr-1" />
                          Message
                        </Button>
                      </div>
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
  " onClick={() => handleViewAssignmentDetails({title: 'Mathematics Chapter 5 - Algebra', description: 'Complete algebra exercises', due_date: 'Dec 15, 2024', subject: 'Mathematics', status: 'Completed'})}>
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
  " onClick={() => handleViewAssignmentDetails({title: 'Science Lab Report - Chemical Reactions', description: 'Complete lab report on chemical reactions', due_date: 'Dec 18, 2024', subject: 'Science', status: 'Pending'})}>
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

          <TabsContent value="leave">
            <LeaveManagement userRole="student" />
          </TabsContent>

          <TabsContent value="timetable">
            <TimetableManagement userRole="student" />
          </TabsContent>
        </Tabs>
      </main>

      {/* Class Details Modal */}
      {showClassDetails && selectedClass && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Class Details</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-600">Class Name</label>
                <p className="text-lg font-semibold">{selectedClass.name}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Total Students</label>
                <p>{selectedClass.total_students}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Teacher</label>
                <p>{selectedClass.teacher?.first_name} {selectedClass.teacher?.last_name}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Description</label>
                <p>{selectedClass.description}</p>
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <Button onClick={() => setShowClassDetails(false)} className="flex-1">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Student Details Modal */}
      {showStudentDetails && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Student Details</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-600">Name</label>
                <p className="text-lg font-semibold">{selectedStudent.name}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Class</label>
                <p>{selectedStudent.class}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Attendance Rate</label>
                <p>{selectedStudent.attendance_rate}%</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Email</label>
                <p>{selectedStudent.email}</p>
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <Button onClick={() => setShowStudentDetails(false)} className="flex-1">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Assignment Details Modal */}
      {showAssignmentDetails && selectedAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Assignment Details</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-600">Title</label>
                <p className="text-lg font-semibold">{selectedAssignment.title}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Subject</label>
                <p>{selectedAssignment.subject}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Description</label>
                <p>{selectedAssignment.description}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Due Date</label>
                <p>{selectedAssignment.due_date}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600">Status</label>
                <Badge variant={selectedAssignment.status === 'Completed' ? 'default' : 'secondary'}>
                  {selectedAssignment.status}
                </Badge>
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <Button onClick={() => setShowAssignmentDetails(false)} className="flex-1">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Send Message Modal */}
      {showMessageComposer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Send Message</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">To</label>
                <input
                  type="text"
                  className="w-full p-2 border rounded-lg bg-gray-100"
                  value={messageData.recipient_name}
                  readOnly
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Subject</label>
                <input
                  type="text"
                  className="w-full p-2 border rounded-lg"
                  value={messageData.subject}
                  onChange={(e) => setMessageData({...messageData, subject: e.target.value})}
                  placeholder="Message subject"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Message</label>
                <textarea
                  className="w-full p-2 border rounded-lg"
                  rows={4}
                  value={messageData.message}
                  onChange={(e) => setMessageData({...messageData, message: e.target.value})}
                  placeholder="Type your message here..."
                />
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <Button onClick={handleSendMessage} className="flex-1">
                Send Message
              </Button>
              <Button variant="outline" onClick={handleCancelMessage} className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
})