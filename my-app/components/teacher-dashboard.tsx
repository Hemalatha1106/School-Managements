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

interface TeacherStats {
  total_classes: number
  total_students: number
}

export function TeacherDashboard() {
  const { user: currentUser } = useAuth()
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState("overview")
  const [showCreateAssignmentForm, setShowCreateAssignmentForm] = useState(false)
  const [showAssignmentDetails, setShowAssignmentDetails] = useState(false)
  const [showEditAssignmentForm, setShowEditAssignmentForm] = useState(false)
  const [showMessageComposer, setShowMessageComposer] = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState<any>(null)
  const [selectedStudent, setSelectedStudent] = useState<any>(null)
  const [messageRecipient, setMessageRecipient] = useState<any>(null)
  const [newAssignment, setNewAssignment] = useState({
    title: '',
    description: '',
    due_date: '',
    class_id: '',
    subject: '',
    total_marks: 100
  })
  const [messageData, setMessageData] = useState({
    subject: '',
    message: '',
    recipient_id: '',
    recipient_name: ''
  })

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

  const handleCreateAssignment = () => {
    toast({
      title: "Create Assignment",
      description: "Opening assignment creation form...",
    })
    // In a real implementation, this would open a modal or navigate to assignment creation page
  }

  const handleViewAssignment = (assignmentId: string) => {
    toast({
      title: "View Assignment",
      description: `Opening assignment ${assignmentId} details...`,
    })
    // In a real implementation, this would open assignment details modal/page
  }

  const handleEditAssignment = (assignmentId: string) => {
    toast({
      title: "Edit Assignment",
      description: `Opening assignment ${assignmentId} for editing...`,
    })
    // In a real implementation, this would open assignment edit modal/page
  }

  const handleDownloadSubmission = (submissionId: string) => {
    toast({
      title: "Download Submission",
      description: `Downloading submission ${submissionId}...`,
    })
    // In a real implementation, this would trigger file download
  }

  const handleGradeSubmission = (submissionId: string) => {
    toast({
      title: "Grade Submission",
      description: `Opening grading interface for submission ${submissionId}...`,
    })
    // In a real implementation, this would open grading modal/interface
  }

  const handleCreateAssignmentClick = () => {
    setShowCreateAssignmentForm(true)
  }

  const handleSaveNewAssignment = () => {
    if (!newAssignment.title || !newAssignment.description || !newAssignment.due_date || !newAssignment.class_id) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please fill in all required fields",
      })
      return
    }

    // Here you would typically make an API call to create the assignment
    toast({
      title: "Assignment Created Successfully",
      description: `"${newAssignment.title}" has been created and assigned to the selected class`,
    })

    // Reset form
    setNewAssignment({
      title: '',
      description: '',
      due_date: '',
      class_id: '',
      subject: '',
      total_marks: 100
    })
    setShowCreateAssignmentForm(false)
  }

  const handleCancelCreateAssignment = () => {
    setNewAssignment({
      title: '',
      description: '',
      due_date: '',
      class_id: '',
      subject: '',
      total_marks: 100
    })
    setShowCreateAssignmentForm(false)
  }

  const handleViewAssignmentDetails = (assignment: any) => {
    setSelectedAssignment(assignment)
    setShowAssignmentDetails(true)
  }

  const handleEditAssignmentClick = (assignment: any) => {
    setSelectedAssignment(assignment)
    setNewAssignment({
      title: assignment.title || '',
      description: assignment.description || '',
      due_date: assignment.due_date || '',
      class_id: assignment.class_id || '',
      subject: assignment.subject || '',
      total_marks: assignment.total_marks || 100
    })
    setShowEditAssignmentForm(true)
  }

  const handleSaveEditedAssignment = () => {
    if (!newAssignment.title || !newAssignment.description || !newAssignment.due_date) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please fill in all required fields",
      })
      return
    }

    toast({
      title: "Assignment Updated Successfully",
      description: `"${newAssignment.title}" has been updated`,
    })

    setShowEditAssignmentForm(false)
    setSelectedAssignment(null)
  }

  const handleCancelEditAssignment = () => {
    setShowEditAssignmentForm(false)
    setSelectedAssignment(null)
    setNewAssignment({
      title: '',
      description: '',
      due_date: '',
      class_id: '',
      subject: '',
      total_marks: 100
    })
  }

  const handleDownloadSubmissionClick = (studentId: number, assignmentId: number) => {
    // Simulate download
    toast({
      title: "Download Started",
      description: "Assignment submission is being downloaded",
    })
  }

  const handleGradeSubmissionClick = (studentId: number, assignmentId: number) => {
    toast({
      title: "Grade Assignment",
      description: "Opening grading interface for student submission",
    })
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

  useEffect(() => {
    if (!currentUser) {
      setIsLoading(false)
      return
    }

    const fetchTeacherData = async () => {
      setIsLoading(true)
      setError(null)
      try {
        // Fetch all required data in parallel for performance
        const [classesRes, studentsRes, tasksRes, todayTasksRes] = await Promise.all([
          api.teachers.classes(currentUser.id),
          apiClient.get(`/teachers/${currentUser.id}/students/`, { params: { action: 'list' } }),
          api.tasks.list(),
          api.tasks.todayTasks(),
        ])

        if (classesRes.success && Array.isArray(classesRes.data)) {
          setClasses(classesRes.data)
        } else {
          throw new Error(classesRes.message || "Failed to fetch your classes.")
        }

        if (studentsRes.success && Array.isArray(studentsRes.data)) {
          setStudents(studentsRes.data)
        } else {
          // It's possible a teacher has no students yet, so don't throw an error, just warn.
          console.warn(studentsRes.message || "Could not fetch students for this teacher.")
          setStudents([])
        }

        if (tasksRes.success && Array.isArray(tasksRes.data)) {
          setTasks(tasksRes.data as any[])
        }

        if (todayTasksRes.success && Array.isArray(todayTasksRes.data)) {
          setTodayTasks(todayTasksRes.data as any[])
        }

        // Calculate stats based on the fetched data
        const totalStudents = Array.isArray(studentsRes.data) ? studentsRes.data.length : 0
        setStats({
          total_classes: Array.isArray(classesRes.data) ? classesRes.data.length : 0,
          total_students: totalStudents,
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
    <div className="flex flex-col lg:flex-row gap-6">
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
                      </Button>My Classes
                  </CardContent>
                </Card>
              ))}
            </div>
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
                <Button className="bg-gradient-to-r from-gradient-primary to-gradient-secondary hover:from-gradient-primary/90 hover:to-gradient-secondary/90" onClick={handleCreateAssignmentClick}>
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
  " onClick={() => handleViewAssignmentDetails({title: 'Mathematics Chapter 5 - Algebra', description: 'Complete algebra exercises', due_date: 'Dec 15, 2024', class_id: '10-A', subject: 'Mathematics', total_marks: 100})}>
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button variant="outline" size="sm" className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white
    hover:bg-blue-500 dark:hover:bg-blue-600
  " onClick={() => handleEditAssignmentClick({title: 'Mathematics Chapter 5 - Algebra', description: 'Complete algebra exercises', due_date: 'Dec 15, 2024', class_id: '10-A', subject: 'Mathematics', total_marks: 100})}>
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
  " onClick={() => handleViewAssignmentDetails({title: 'Science Lab Report - Chemical Reactions', description: 'Complete lab report on chemical reactions', due_date: 'Dec 18, 2024', class_id: '9-B', subject: 'Science', total_marks: 100})}>
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button variant="outline" size="sm" className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white
    hover:bg-blue-500 dark:hover:bg-blue-600
  " onClick={() => handleEditAssignmentClick({title: 'Science Lab Report - Chemical Reactions', description: 'Complete lab report on chemical reactions', due_date: 'Dec 18, 2024', class_id: '9-B', subject: 'Science', total_marks: 100})}>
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
  " onClick={() => handleViewAssignmentDetails({title: 'English Literature Essay', description: 'Write an essay on English literature', due_date: 'Dec 20, 2024', class_id: '10-A', subject: 'English', total_marks: 100})}>
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button variant="outline" size="sm" className="
    px-4 py-2 rounded-lg
    text-black dark:text-white
    hover:text-black dark:hover:text-white
    hover:bg-blue-500 dark:hover:bg-blue-600
  " onClick={() => handleEditAssignmentClick({title: 'English Literature Essay', description: 'Write an essay on English literature', due_date: 'Dec 20, 2024', class_id: '10-A', subject: 'English', total_marks: 100})}>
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
  " onClick={() => handleDownloadSubmissionClick(1, 1)}>
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                        <Button size="sm" className="bg-gradient-to-r from-gradient-primary to-gradient-secondary" onClick={() => handleGradeSubmissionClick(1, 1)}>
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
  " onClick={() => handleDownloadSubmissionClick(2, 2)}>
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                        <Button size="sm" className="bg-gradient-to-r from-gradient-primary to-gradient-secondary" onClick={() => handleGradeSubmissionClick(2, 2)}>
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
  " onClick={() => handleDownloadSubmissionClick(3, 3)}>
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                        <Button size="sm" className="bg-gradient-to-r from-gradient-primary to-gradient-secondary" onClick={() => handleGradeSubmissionClick(3, 3)}>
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

          <TabsContent value="timetable">
            <TimetableManagement userRole="teacher" />
          </TabsContent>
        </Tabs>
      </main>

      {/* Create Assignment Form Modal */}
      {showCreateAssignmentForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Create New Assignment</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  className="w-full p-2 border rounded-lg"
                  value={newAssignment.title}
                  onChange={(e) => setNewAssignment({...newAssignment, title: e.target.value})}
                  placeholder="Assignment title"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  className="w-full p-2 border rounded-lg"
                  rows={3}
                  value={newAssignment.description}
                  onChange={(e) => setNewAssignment({...newAssignment, description: e.target.value})}
                  placeholder="Assignment description"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Class</label>
                <select
                  className="w-full p-2 border rounded-lg"
                  value={newAssignment.class_id}
                  onChange={(e) => setNewAssignment({...newAssignment, class_id: e.target.value})}
                >
                  <option value="">Select Class</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Subject</label>
                <input
                  type="text"
                  className="w-full p-2 border rounded-lg"
                  value={newAssignment.subject}
                  onChange={(e) => setNewAssignment({...newAssignment, subject: e.target.value})}
                  placeholder="Subject"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Due Date</label>
                <input
                  type="date"
                  className="w-full p-2 border rounded-lg"
                  value={newAssignment.due_date}
                  onChange={(e) => setNewAssignment({...newAssignment, due_date: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Total Marks</label>
                <input
                  type="number"
                  className="w-full p-2 border rounded-lg"
                  value={newAssignment.total_marks}
                  onChange={(e) => setNewAssignment({...newAssignment, total_marks: parseInt(e.target.value)})}
                  min="1"
                  max="100"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <Button onClick={handleSaveNewAssignment} className="flex-1">
                Create Assignment
              </Button>
              <Button variant="outline" onClick={handleCancelCreateAssignment} className="flex-1">
                Cancel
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
                <label className="block text-sm font-medium text-gray-600">Description</label>
                <p>{selectedAssignment.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600">Class</label>
                  <p>{selectedAssignment.class_id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600">Subject</label>
                  <p>{selectedAssignment.subject}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600">Due Date</label>
                  <p>{selectedAssignment.due_date}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600">Total Marks</label>
                  <p>{selectedAssignment.total_marks}</p>
                </div>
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

      {/* Edit Assignment Form Modal */}
      {showEditAssignmentForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Edit Assignment</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  className="w-full p-2 border rounded-lg"
                  value={newAssignment.title}
                  onChange={(e) => setNewAssignment({...newAssignment, title: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  className="w-full p-2 border rounded-lg"
                  rows={3}
                  value={newAssignment.description}
                  onChange={(e) => setNewAssignment({...newAssignment, description: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Due Date</label>
                <input
                  type="date"
                  className="w-full p-2 border rounded-lg"
                  value={newAssignment.due_date}
                  onChange={(e) => setNewAssignment({...newAssignment, due_date: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Total Marks</label>
                <input
                  type="number"
                  className="w-full p-2 border rounded-lg"
                  value={newAssignment.total_marks}
                  onChange={(e) => setNewAssignment({...newAssignment, total_marks: parseInt(e.target.value)})}
                />
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <Button onClick={handleSaveEditedAssignment} className="flex-1">
                Save Changes
              </Button>
              <Button variant="outline" onClick={handleCancelEditAssignment} className="flex-1">
                Cancel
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
}