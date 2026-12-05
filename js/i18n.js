(() => {
    const STORAGE_KEY = "aecpt_language";
    const translations = {
        "Trang chủ | AECPT": "Home | AECPT",
        "Trang chủ": "Home",
        "Task Management": "Quản lý công việc",
        "Đang chuyển đến trang đăng nhập...": "Redirecting to sign in...",
        "Trang tiếp theo": "Next page",
        "Event": "Event",
        "Cùng AI bắt đầu công việc.": "Start your work with AI.",
        "Chưa có sự kiện đang diễn ra": "No active event",
        "Tạo sự kiện để AI lên kế hoạch.": "Create an event for AI to plan.",
        "+ Tạo sự kiện": "+ Create event",
        "Sự kiện hiện tại": "Current event",
        "Sự kiện đang chọn": "Selected event",
        "Đã diễn ra": "Past event",
        "Sắp diễn ra": "Upcoming",
        "Đang chọn": "Selected",
        "Đang diễn ra": "In progress",
        "Mô tả sự kiện...": "Event description...",
        "0 công việc": "0 tasks",
        "Hoàn tất sự kiện": "Complete event",
        "Trợ lý AI": "AI assistant",
        "Đồng hành cùng sự kiện của bạn": "Your event planning companion",
        "Chào": "Hello",
        "bạn": "there",
        "! Mình là trợ lý AI của ban Multimedia. Hãy tạo sự kiện để bắt đầu lên kế hoạch, chia việc và theo dõi tiến độ đúng ngữ cảnh.": "! I’m the Multimedia team’s AI assistant. Create an event to start planning, assigning tasks, and tracking progress.",
        "Công việc hôm nay": "Today's tasks",
        "Xem các task cần hoàn thành.": "View tasks that need to be completed.",
        "Deadline sắp tới": "Upcoming deadlines",
        "Kiểm tra những deadline gần nhất.": "Check the nearest deadlines.",
        "Lập timeline sự kiện": "Plan event timeline",
        "Gợi ý & tính đường găng CPM.": "Suggestions & CPM critical path.",
        "AI chỉ gợi ý, bạn quyết định.": "AI only suggests. You decide.",
        "Tạo sự kiện": "Create event",
        "Tên sự kiện": "Event name",
        "Mô tả sự kiện": "Event description",
        "Hủy": "Cancel",
        "Đính kèm tệp": "Attach a file",
        "Nhắn tin với trợ lý AI...": "Message the AI assistant...",
        "Nhập tin nhắn": "Enter a message",
        "Gửi tin nhắn": "Send message",
        "Đóng": "Close",
        "Ví dụ: Workshop mùa hè 2025": "e.g. Summer Workshop 2025",
        "Mô tả ngắn gọn về sự kiện...": "Briefly describe the event...",

        "Lịch sử sự kiện | AECPT": "Event history | AECPT",
        "Lịch sử sự kiện": "Event history",
        "Lịch sử": "History",
        "Xem lại sự kiện và công việc đã qua.": "Review events and tasks from the Multimedia team.",
        "Lọc theo năm": "Filter by year",
        "Tất cả năm": "All years",
        "Đang tải sự kiện...": "Loading events...",
        "Kết thúc gần nhất": "Sorted by nearest end date",
        "Ngày bắt đầu": "Start date",
        "Ngày kết thúc": "End date",
        "Trạng thái": "Status",
        "Đang tải dữ liệu từ Supabase...": "Loading data from Supabase...",
        "Tìm kiếm tên sự kiện...": "Search event names...",
        "Danh sách sự kiện": "Event list",
        "Không thể tải dữ liệu": "Unable to load data",
        "Đã hoàn thành": "Completed",
        "Đã hoàn tất": "Completed",
        "Chưa hoàn thành": "Incomplete",
        "Chưa hoàn tất": "Incomplete",
        "Đã hủy": "Cancelled",
        "Đang cập nhật": "Updating",
        "Không có sự kiện nào.": "There are no events.",
        "Không tìm thấy sự kiện phù hợp.": "No matching events found.",
        "Không tìm thấy sự kiện phù hợp với bộ lọc.": "No events match the current filters.",
        "Supabase hiện chưa có dữ liệu sự kiện.": "There is no event data in Supabase yet.",

        "Đăng nhập | AECPT": "Sign in | AECPT",
        "WORDSPACE FOR MULTIMEDIA": "WORKSPACE FOR MULTIMEDIA",
        "Quản lý công việc": "Manage work",
        "thông minh hơn": "smarter",
        "Trợ lý ảo giúp ban Multimedia tổ chức và theo dõi công việc.": "An AI assistant that helps the Multimedia team organize, track, and complete work.",
        "Kế hoạch sáng tạo": "Creative plan",
        "Lên ý tưởng nội dung": "Develop content ideas",
        "Nội dung • Đã hoàn thành": "Content • Completed",
        "Thiết kế ấn phẩm truyền thông": "Design promotional materials",
        "Thiết kế • Đang thực hiện": "Design • In progress",
        "Hoàn thiện video sự kiện": "Finish the event video",
        "Sản xuất • Hôm nay": "Production • Today",
        "Mỗi việc, một bước tiến": "Every task is a step forward",
        "Cùng nhau hoàn thành": "Achieve more together",
        "Chào mừng trở lại!": "Welcome back!",
        "CHÀO MỪNG TRỞ LẠI": "WELCOME BACK",
        "Đăng nhập để tiếp tục": "Sign in to the Multimedia team workspace",
        "TẠO TÀI KHOẢN": "CREATE ACCOUNT",
        "Đăng ký tài khoản": "Create an account",
        "Tạo tài khoản để tham gia không gian làm việc của ban Multimedia.": "Create an account to join the Multimedia team workspace.",
        "Nhập email và mật khẩu nhé.": "Please enter your email and password.",
        "Đang đăng nhập...": "Signing in...",
        "Đang tạo tài khoản...": "Creating account...",
        "Vui lòng nhập họ và tên.": "Please enter your full name.",
        "Tạo tài khoản thành công. Tài khoản cần được trưởng nhóm liên kết với thành viên trước khi dùng workspace.": "Account created. A team leader must link it to a member before you can access the workspace.",
        "Đã tạo tài khoản. Hãy kiểm tra email để xác nhận, sau đó liên hệ trưởng nhóm để được liên kết với workspace.": "Account created. Check your email to confirm, then contact your team leader to be linked to the workspace.",
        "Vui lòng liên hệ quản trị viên của ban Multimedia để được hỗ trợ đặt lại mật khẩu.": "Contact the Multimedia team administrator for help resetting your password.",
        "Email công việc": "Work email",
        "Mật khẩu": "Password",
        "Hiện": "Show",
        "Ẩn": "Hide",
        "Ghi nhớ đăng nhập": "Remember me",
        "Quên mật khẩu?": "Forgot password?",
        "Đăng nhập": "Sign in",
        "Chưa có tài khoản?": "Don't have an account?",
        "Đăng ký": "Sign up",
        "Họ và tên": "Full name",
        "Tạo tài khoản": "Create account",
        "Tài khoản mới cần được trưởng nhóm liên kết để truy cập.": "Creating an account does not grant workspace access. A team leader must link the account to a team member.",
        "Đã có tài khoản?": "Already have an account?",
        "Hệ thống nội bộ ban Multimedia.": "This is an internal system for Multimedia team members only.",
        "Nhập email công việc": "Enter your work email",
        "Nhập mật khẩu": "Enter your password",
        "Nhập họ và tên": "Enter your full name",
        "Tối thiểu 8 ký tự": "At least 8 characters",
        "KHÔI PHỤC TÀI KHOẢN": "ACCOUNT RECOVERY",
        "Đặt lại mật khẩu | AECPT": "Reset password | AECPT",
        "Đặt lại mật khẩu": "Reset password",
        "Đặt mật khẩu mới.": "Choose a new password for your account.",
        "Đang xác minh liên kết...": "Verifying recovery link...",
        "Quay lại đăng nhập": "Back to sign in",
        "Liên kết không hợp lệ hoặc đã hết hạn. Hãy yêu cầu email khôi phục mới.": "This link is invalid or has expired. Request a new password recovery email.",
        "Đặt lại mật khẩu thành công. Bạn có thể quay lại đăng nhập.": "Password reset successfully. You can now return to sign in.",
        "Không thể xác minh liên kết khôi phục:": "Unable to verify recovery link:",
        "Không cập nhật được mật khẩu:": "Unable to update password:",
        "Email hoặc mật khẩu không chính xác. Vui lòng thử lại.": "The email or password is incorrect. Please try again.",
        "Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.": "This email is already registered. Please sign in or use a different email.",
        "Email chưa được xác nhận. Vui lòng kiểm tra hộp thư của bạn.": "Your email has not been confirmed. Please check your inbox.",
        "Mật khẩu chưa đủ mạnh. Vui lòng chọn mật khẩu dài và an toàn hơn.": "Your password is not strong enough. Please choose a longer, more secure password.",
        "Bạn thao tác quá nhiều lần. Vui lòng chờ một lúc rồi thử lại.": "Too many attempts. Please wait a moment and try again.",
        "Không thể đăng nhập lúc này. Vui lòng thử lại.": "Unable to sign in right now. Please try again.",
        "Không thể tạo tài khoản lúc này. Vui lòng thử lại.": "Unable to create an account right now. Please try again.",
        "Không thể gửi email khôi phục lúc này. Vui lòng thử lại.": "Unable to send a recovery email right now. Please try again.",
        "Đã xảy ra lỗi. Vui lòng thử lại.": "An error occurred. Please try again.",
        "Vui lòng nhập email.": "Please enter your email.",
        "Email không đúng định dạng. Ví dụ: ten@congty.com.": "Invalid email format. For example: name@company.com.",
        "Vui lòng nhập mật khẩu.": "Please enter your password.",
        "Nhập email hợp lệ để nhận liên kết đặt lại mật khẩu.": "Enter a valid email address to receive a password reset link.",
        "Không kết nối được Supabase. Vui lòng tải lại trang.": "Could not connect to Supabase. Please reload the page.",
        "Đang gửi...": "Sending...",
        "Đang gửi email khôi phục...": "Sending recovery email...",
        "Đã tiếp nhận yêu cầu. Nếu email có tài khoản, bạn sẽ nhận được liên kết đặt lại mật khẩu; nếu chưa đăng ký, sẽ không có email được gửi. Vì lý do bảo mật, hệ thống không xác nhận email có tài khoản hay không.": "Your request has been received. If an account exists for this email, you will receive a password reset link. If it is not registered, no email will be sent. For security reasons, we cannot confirm whether an account exists for this email.",

        "Thành viên | AECPT": "Members | AECPT",
        "Thành viên": "Members",
        "Quản lý và theo dõi thông tin các thành viên trong ban Multimedia.": "Manage and view information about Multimedia team members.",
        "Thêm thành viên": "Add member",
        "Tất cả thành viên": "All members",
        "Danh sách thành viên": "Member list",
        "Đang tải...": "Loading...",
        "Xóa bộ lọc": "Clear filters",
        "Nhóm chức năng": "Functional group",
        "Vai trò": "Role",
        "Email": "Email",
        "Thao tác": "Actions",
        "Chưa có thành viên": "No members yet",
        "Chưa có thành viên.": "The member list will appear here when data is available.",
        "Chưa có dữ liệu": "No data available",
        "Ban Multimedia": "Multimedia team",
        "Chi tiết thành viên": "Member details",
        "Thêm thành viên mới vào không gian ban Multimedia": "Add a new member to the Multimedia team workspace",
        "Mật khẩu khởi tạo": "Temporary password",
        "Tối thiểu 8 ký tự. Gửi riêng cho thành viên.": "The password must be at least 8 characters. Share it with the member privately.",
        "Chọn vai trò": "Select a role",
        "Trưởng nhóm": "Team leader",
        "Trưởng nhóm, Thành viên": "Team leader, Member",
        "Cập nhật thông tin thành viên": "Update member information",
        "Cập nhật nhóm và giờ rảnh": "Update the member's functional groups and availability",
        "Họ và tên *": "Full name *",
        "Vui lòng nhập họ và tên": "Please enter a full name",
        "Chọn nhóm tham gia": "Select the functional groups the member belongs to",
        "Chọn nhóm chức năng": "Select functional groups",
        "Thời gian rảnh": "Availability",
        "Chọn ngày và giờ rảnh (06:00–22:00)": "Select the days and hours the member is available (06:00–22:00)",
        "Thứ 2": "Monday",
        "Thứ 3": "Tuesday",
        "Thứ 4": "Wednesday",
        "Thứ 5": "Thursday",
        "Thứ 6": "Friday",
        "Thứ 7": "Saturday",
        "Chủ nhật": "Sunday",
        "Chọn một ngày ở trên để đặt giờ rảnh.": "Select a day above to set available hours.",
        "Lưu thời gian rảnh": "Save availability",
        "Lưu thành viên": "Save member",
        "Tìm kiếm thành viên...": "Search members...",
        "Nhập địa chỉ email": "Enter an email address",
        "Nhập mật khẩu ban đầu": "Enter a temporary password",
        "Hiện mật khẩu": "Show password",
        "Đóng cửa sổ": "Close dialog",
        "Nhập tên thành viên": "Enter a member name",

        "Công việc của tôi | AECPT": "My tasks | AECPT",
        "Công việc của tôi": "My tasks",
        "Công việc được giao cho bạn.": "Tasks assigned to you.",
        "Công việc chưa hoàn thành của nhóm đến hạn trong hôm nay và 3 ngày tới.": "Incomplete team tasks due today or within the next 3 days.",
        "Đến hạn hôm nay": "Due today",
        "Đến hạn ngày mai": "Due tomorrow",
        "Lọc": "Filter",
        "Tất cả nhóm": "All groups",
        "Đặt lại bộ lọc": "Reset filters",
        "Tổng công việc": "Total tasks",
        "Chưa bắt đầu": "Not started",
        "Đang thực hiện": "In progress",
        "Tất cả": "All",
        "Chờ duyệt": "Pending review",
        "Tên công việc": "Task name",
        "Nhóm": "Group",
        "Người giao": "Assigned by",
        "Deadline": "Deadline",
        "Mức độ ưu tiên": "Priority",
        "Đang tải danh sách công việc...": "Loading task list...",
        "Đang tải dữ liệu...": "Loading data...",
        "Tiến độ của tôi": "My progress",
        "Chưa có dữ liệu tiến độ.": "Progress will be updated when task data is available.",
        "Chi tiết công việc": "Task details",
        "Thông tin & trạng thái": "Info & status",
        "Bắt đầu công việc": "Start task",
        "Cập nhật trạng thái": "Update status",
        "Đánh dấu hoàn thành": "Mark as complete",
        "Cập nhật trạng thái.": "Update status.",
        "Công việc được giao": "Assigned task",
        "Lưu cập nhật": "Save changes",
        "Vai trò": "Role",
        "Tìm kiếm công việc...": "Search tasks...",
        "Thống kê công việc": "Task statistics",
        "Lọc theo trạng thái": "Filter by status",
        "Trang trước": "Previous page",
        "Trang sau": "Next page",
        "Đóng popup": "Close dialog",
        "Không tìm thấy công việc phù hợp.": "No matching tasks found.",
        "Chọn ngày để xem lịch trong ngày hoặc chọn công việc để xem chi tiết.": "Select a date to view its schedule or choose a task to see its details.",
        "Chọn ngày bất kỳ để xem lịch trong ngày. Tháng này chưa có deadline.": "Select a date to view its schedule. There are no deadlines this month.",
        "Deadline được hiển thị theo ngày, không gán giờ nếu dữ liệu không có.": "Deadlines are shown by day; times are not assumed when they are not in the data.",
        "Không có deadline trong tuần này.": "No deadlines this week.",
        "Không có deadline nào trong ngày này.": "No deadlines on this day.",
        "Không có deadline trong tháng này.": "No deadlines this month.",
        "Chọn ngày đã chọn": "Select date",
        "Ngày đã chọn": "Selected day",
        "Mở công việc để xem chi tiết.": "Open My Tasks to view the full details.",
        "Không có mô tả.": "No description.",
        "Chưa đủ dữ liệu": "Not enough data",
        "Chưa có vai trò": "No role assigned",
        "Chưa có dữ liệu công việc.": "No task data available.",
        "Chưa có dữ liệu": "No data available",
        "Chưa cập nhật": "Not updated",
        "Chưa phân nhóm": "No group assigned",
        "Chưa đăng": "Not published",
        "Đã đăng": "Published",
        "Chưa rõ": "Unknown",
        "Đã đăng bài": "Published",
        "Đường găng": "Critical path",
        "Dự phòng:": "Backup:",
        "Không tìm thấy thành viên cần cập nhật.": "Could not find the member to update.",
        "Không xác định được thành viên hoặc công việc.": "Could not identify the member or task.",
        "Không xác định được thành viên đang đăng nhập.": "Could not identify the signed-in member.",
        "Bạn không được phân công vào công việc này.": "You are not assigned to this task.",
        "Không có phân công nào được cập nhật. Kiểm tra quyền truy cập.": "No assignments were updated. Check access permissions.",
        "Không thể tải dữ liệu": "Unable to load data",
        "Không thể tải dữ liệu từ Supabase.": "Unable to load data from Supabase.",
        "Liên kết không hợp lệ": "Invalid link",
        "Không kết nối được Supabase. Hãy tải lại trang.": "Could not connect to Supabase. Please reload the page.",
        "Vui lòng nhập tên hiển thị.": "Please enter a display name.",
        "Mật khẩu cần có ít nhất 8 ký tự.": "The password must be at least 8 characters.",
        "Hai mật khẩu chưa khớp.": "The passwords do not match.",
        "Đã cập nhật tên hiển thị.": "Display name updated.",
        "Đã cập nhật mật khẩu.": "Password updated.",
        "Đang xóa...": "Deleting...",
        "Lưu thời gian rảnh": "Save availability",
        "Vui lòng thử tải lại trang": "Please try reloading the page.",
        "Không có sự kiện đang diễn ra.": "There is no active event.",
        "Không thể tải dữ liệu công việc...": "Unable to load task data...",
        "Tài khoản chưa được liên kết với thành viên. Hãy thêm liên kết trong bảng team_members.": "This account is not linked to a member. Add a link in the team_members table.",
        "Không thể tải thông tin sự kiện.": "Unable to load event information.",
        "Không thể tải dữ liệu lịch sử:": "Unable to load event history:",
        "Nhãn nộp bài": "Submission label",
        "Số thứ tự": "Sequence number",
        "Mã sự kiện": "Event ID",
        "Đăng trên trang chính": "Published on the main page",
        "Phương thức đăng": "Publishing method",
        "Cờ chất lượng dữ liệu": "Data quality flag",
        "Tệp đính kèm": "Attachments",
        "Tải lên": "Upload",
        "Đã lưu link bài làm.": "Submission link saved.",
        "Link bài làm đã được lưu.": "Submission link saved.",
        "Xóa link bài làm": "Delete submission link",
        "Lưu tiến độ": "Save progress",
        "Đang lưu...": "Saving...",
        "Đang cập nhật...": "Updating...",
        "Không thể tải thông tin công việc...": "Unable to load task information...",
        "Không tìm thấy công việc.": "Task not found.",
        "Không thể tải dữ liệu sự kiện.": "Unable to load event data.",
        "Không có thành viên nào.": "There are no members.",
        "Đã lưu thời gian rảnh.": "Availability saved.",
        "Không thể thêm thành viên. Vui lòng thử lại.": "Unable to add member. Please try again.",
        "Không thể cập nhật thông tin. Vui lòng thử lại.": "Unable to update information. Please try again.",
        "Không thể tải chi tiết thành viên.": "Unable to load member details.",
        "Lỗi Supabase": "Supabase error",
        "Đang tải thông tin công việc...": "Loading task information...",
        "Thông tin thành viên": "Member information",
        "Thứ": "Day",
        "Tất cả năm": "All years",
        "Đang tải dữ liệu...": "Loading data...",
        "Tìm kiếm công việc...": "Search tasks...",
        "Trang tiếp theo": "Next page",
        "Tháng": "Month",
        "Tất cả trạng thái": "All statuses",
        "Deadline gần nhất": "Nearest deadline",
        "Deadline xa nhất": "Farthest deadline",
        "Ngày lên sóng mới nhất": "Latest on-air date",
        "Nhóm phụ trách": "Responsible group",
        "Thành viên phụ trách": "Assigned member",
        "Tất cả thành viên": "All members",
        "Sự kiện / Loại": "Event / Type",
        "Người thực hiện": "Assignee",
        "Ngày lên sóng": "On-air date",
        "Deadline gói": "Package deadline",
        "Tình trạng đăng": "Publishing status",
        "Bạn chỉ cập nhật được công việc của mình.": "You can view all team tasks and update the status of tasks assigned to you.",
        "Xem chi tiết": "View details",
        "Hiện chỉ lưu trạng thái.": "The database currently stores only task status; progress, notes, and attachments are not supported.",
        "Bình luận": "Comments",
        "Chưa có bình luận nào.": "No comments yet.",
        "Đang tải bình luận...": "Loading comments...",
        "Đang gửi bình luận...": "Sending comment...",
        "Bình luận đã bị xóa.": "This comment was deleted.",
        "Viết bình luận...": "Write a comment...",
        "Viết bình luận": "Write a comment",
        "Gửi bình luận": "Send comment",
        "Xóa bình luận": "Delete comment",
        "Bạn có chắc muốn xóa bình luận này không?": "Are you sure you want to delete this comment?",
        "Đã xóa bình luận.": "Comment deleted.",
        "Không thể xóa bình luận này. Kiểm tra quyền truy cập.": "Unable to delete this comment. Check your permissions.",
        "Trả lời": "Reply",
        "Trả lời bình luận": "Reply to comment",
        "Hủy trả lời": "Cancel reply",

        "Lịch & Deadline | AECPT": "Calendar & Deadlines | AECPT",
        "Lịch & Deadline": "Calendar & Deadlines",
        "Lịch và deadline sắp tới.": "Calendar & upcoming deadlines.",
        "Hôm nay": "Today",
        "Deadline hôm nay": "Due today",
        "Trong 7 ngày tới": "Next 7 days",
        "Đã quá hạn": "Overdue",
        "Lịch tháng": "Month",
        "Lịch tuần": "Week",
        "Gantt Chart": "Gantt chart",
        "Chỉ công việc của tôi": "My tasks only",
        "Thời gian và tiến độ công việc.": "Track task schedules and progress.",
        "Ngày": "Day",
        "Tuần": "Week",
        "Tháng": "Month",
        "Công việc": "Task",
        "Deadline theo ngày.": "Deadlines are shown by day.",
        "Cần chú ý.": "Tasks that need attention.",
        "Mô tả công việc": "Task description",
        "Mã công việc": "Task ID",
        "Sự kiện": "Event",
        "Loại công việc": "Task type",
        "Mức ưu tiên": "Priority",
        "Người thực hiện": "Assignee",
        "Bắt đầu": "Start",
        "Lên sóng": "On air",
        "Thời lượng": "Duration",
        "Tiến độ công việc": "Task progress",
        "Ghi chú sự kiện": "Event notes",
        "Thông tin nhóm và lịch thực hiện là thông tin được giao cho bạn.": "Group and schedule details are assigned to you.",
        "Xem chi tiết công việc": "View task details",
        "Chọn ngày trong lịch": "Choose a calendar date",
        "Chọn ngày cần xem": "Choose a date to view",
        "Thời gian trước": "Previous period",
        "Thời gian tiếp theo": "Next period",
        "Chọn tháng cho Gantt Chart": "Choose a month for the Gantt chart",
        "Đóng chi tiết": "Close details",
        "Deadline sắp tới": "Upcoming deadlines",
        "Tháng": "Month",

        "Cài đặt | AECPT": "Settings | AECPT",
        "Cài đặt": "Settings",
        "Bật hoặc tắt chế độ tối": "Turn dark mode on or off",
        "Tài khoản và bảo mật.": "Account & security.",
        "Cài đặt thông báo": "Notification settings",
        "Thông báo và nhắc hạn.": "Notifications & reminders.",
        "Chế độ tối": "Dark mode",
        "Tùy chỉnh giao diện ứng dụng.": "Customize the app appearance.",
        "Thông báo trong ứng dụng": "In-app notifications",
        "Thông báo qua email": "Email notifications",
        "Đang tải thông báo...": "Loading notifications...",
        "Đóng thông báo": "Close notification",
        "Chưa có lịch sử chat": "No chat history",
        "Bảng hiện tại chỉ lưu trạng thái chatbot, chưa lưu nội dung hội thoại.": "The current table stores chatbot state only and does not store conversation content.",
        "Ẩn mật khẩu": "Hide password",
        "Đang đăng xuất…": "Signing out…",
        "Không thể tải công việc. Kiểm tra kết nối và quyền truy cập Supabase.": "Unable to load tasks. Check the Supabase connection and permissions.",
        "Không thể tải sản phẩm. Vui lòng thử lại.": "Unable to load submissions. Please try again.",
        "URL không hợp lệ": "Invalid URL",
        "Không tìm thấy": "Not found",
        "Chưa có lời mời.": "No invitations.",
        "Xác nhận xóa thành viên": "Confirm member removal",
        "Xác nhận xóa lần cuối": "Final removal confirmation",
        "Đang tải tài khoản…": "Loading account…",
        "Đang tải vai trò…": "Loading role…",
        "Thông báo": "Notifications",
        "Công việc mới": "New tasks",
        "Khi bạn được giao công việc.": "When a task is assigned to you.",
        "Thông báo khi được giao công việc": "Notify me when a task is assigned to me",
        "Bật": "On",
        "Nhắc deadline": "Deadline reminders",
        "Nhắc trước khi đến hạn.": "Get reminders before a task is due.",
        "Thông báo nhắc deadline": "Deadline reminder notifications",
        "Thông báo công việc quá hạn": "Overdue task notifications",
        "Bình luận mới": "New comments",
        "Thông báo khi có bình luận trong công việc của bạn.": "Notify me when a comment is added to one of my tasks.",
        "Thông báo bình luận mới": "New comment notifications",
        "Được nhắc tên": "Mentions",
        "Thông báo khi bạn được nhắc tên trong bình luận.": "Notify me when I am mentioned in a comment.",
        "Thông báo khi được nhắc tên": "Mention notifications",
        "Nhắc deadline qua email": "Email deadline reminders",
        "Nhận email nhắc các công việc sắp đến hạn.": "Receive email reminders for upcoming task deadlines.",
        "Tổng kết công việc hằng ngày": "Daily task summary",
        "Nhận email tổng hợp công việc mỗi ngày.": "Receive a daily summary of your tasks by email.",
        "Chọn ngôn ngữ hiển thị trong ứng dụng.": "Choose the display language for the app.",
        "Ngôn ngữ hiển thị": "Display language",
        "Thay đổi áp dụng ngay.": "Changes apply immediately.",
        "Nhắc trước": "Remind me",
        "Nhắc trước (giờ)": "Remind ahead (hours)",
        "1 giờ": "1 hour",
        "3 giờ": "3 hours",
        "6 giờ": "6 hours",
        "12 giờ": "12 hours",
        "24 giờ": "24 hours",
        "48 giờ": "48 hours",
        "Nhắc các công việc đến hạn trong 24 giờ tới.": "Remind me about tasks due within the next 24 hours.",
        "Giờ nhận nhắc nhở": "Reminder time",
        "Giờ Việt Nam (GMT+7)": "Vietnam time (GMT+7)",
        "08:00 hằng ngày: việc đến hạn trong 24 giờ.": "Every day at 08:00, remind me about tasks due within the next 24 hours.",
        "Công việc quá hạn": "Overdue tasks",
        "Nhắc việc đã trễ hạn.": "Remind me about incomplete tasks past their deadlines.",
        "Ngôn ngữ": "Language",
        "Tiếng Việt": "Vietnamese",
        "Chỉ áp dụng cho tài khoản của bạn.": "These preferences apply only to your account.",
        "Áp dụng cho thành viên đang liên kết với tài khoản của bạn.": "These preferences apply to the member linked to your account.",
        "Tài khoản chưa được liên kết với thành viên trong workspace.": "Your account is not linked to a workspace member.",
        "Nhập thời gian nhắc hợp lệ từ 1 đến 168 giờ.": "Enter a reminder lead time from 1 to 168 hours.",
        "Lưu thay đổi": "Save changes",
        "Thông tin tài khoản": "Account information",
        "Tên hiển thị trong hồ sơ.": "Your display name is saved in your Supabase Auth profile.",
        "Tên hiển thị": "Display name",
        "Email đăng nhập": "Login email",
        "Cần đổi email? Liên hệ quản trị viên.": "Email is read-only. Contact an administrator if it needs to be changed.",
        "Đổi mật khẩu": "Change password",
        "Dùng cho lần đăng nhập sau.": "Use your new password the next time you sign in.",
        "Mật khẩu hiện tại": "Current password",
        "Nhập mật khẩu hiện tại": "Enter your current password",
        "Vui lòng nhập mật khẩu hiện tại.": "Please enter your current password.",
        "Mật khẩu hiện tại không đúng.": "The current password is incorrect.",
        "Mật khẩu mới": "New password",
        "Nhập lại mật khẩu mới": "Confirm new password",
        "Cập nhật mật khẩu": "Update password",
        "Phiên đăng nhập": "Session",
        "Đăng xuất khỏi thiết bị này.": "Sign this account out from the current device.",
        "Đăng xuất": "Sign out",
        "Hủy thay đổi": "Discard changes",
        "Nhập tên của bạn": "Enter your name",
        "Ít nhất 8 ký tự": "At least 8 characters",
        "Nhập lại mật khẩu": "Re-enter your password",

        "Workspace for Multimedia": "Workspace for Multimedia",
        "KHÔNG GIAN MULTIMEDIA": "MULTIMEDIA WORKSPACE",
        "PHÒNG ĐANG MỞ": "OPEN ROOM",
        "Đang tải phòng...": "Loading rooms...",
        "Phòng làm việc": "Rooms",
        "Chọn hoặc tạo phòng": "Select or create a room",
        "Tạo phòng mới": "Create a new room",
        "Tạo phòng": "Create room",
        "Tên phòng": "Room name",
        "Nhập tên phòng": "Enter a room name",
        "Chưa có phòng. Tạo phòng mới hoặc chờ lời mời từ nhóm.": "No rooms yet. Create one or wait for an invitation.",
        "Đang tải lời mời...": "Loading invitations...",
        "Lời mời đang chờ": "Pending invitations",
        "Lời mời dành cho bạn": "Invitations for you",
        "Mời vào phòng đang chọn": "Invite to the selected room",
        "Email thành viên": "Member email",
        "Gửi lời mời": "Send invitation",
        "Thành viên trong phòng": "Room members",
        "Lời mời được lưu trong ứng dụng, chưa gửi email. Công việc chưa được tách theo phòng trong database.": "Invitations are stored in the app, but no email is sent. Tasks are not separated by room in the database yet.",
        "Phòng do bạn tạo": "Created by you",
        "Phòng đã tham gia": "Joined room",
        "Không tải được phòng": "Unable to load rooms",
        "Không có lời mời đang chờ.": "No pending invitations.",
        "Cần liên kết tài khoản với thành viên trước khi vào phòng.": "Your account must be linked to a member before joining a room.",
        "Liên hệ trưởng nhóm để liên kết tài khoản với thành viên trước khi vào phòng.": "Ask a team leader to link your account to a member before joining a room.",
        "Chỉ người tạo phòng xem được lời mời đang chờ.": "Only the room creator can view pending invitations.",
        "Chưa có lời mời đang chờ.": "No pending invitations.",
        "Nhập tên phòng trước khi tạo.": "Enter a room name before creating it.",
        "Đã tạo phòng.": "Room created.",
        "Chọn phòng bạn tạo và nhập email hợp lệ.": "Choose a room you created and enter a valid email.",
        "Đã vào phòng.": "Joined the room.",
        "Đã từ chối lời mời.": "Invitation declined.",
        "Đã hủy lời mời.": "Invitation cancelled.",
        "Đã tạo lời mời trong ứng dụng. Người nhận cần vào tài khoản để chấp nhận.": "Invitation created in the app. The recipient must sign in to accept it.",
        "Email này đã có lời mời đang chờ trong phòng.": "This email already has a pending invitation for this room.",
        "Thêm công việc": "Add task",
        "Sửa công việc": "Edit task",
        "Sửa": "Edit",
        "Lưu": "Save",
        "Loại": "Type",
        "Mô tả": "Description",
        "Thông tin đăng bài": "Posting info",
        "Lên trang chính": "On main page",
        "Sản phẩm": "Products",
        "Mã": "ID",
        "Đăng bài": "Posting",
        "Xóa công việc?": "Delete this task?",
        "Không có.": "None.",
        "Chưa phân công.": "Not assigned.",
        "Cần hoàn thành trước": "Must finish first",
        "Chưa có công việc nào.": "No tasks yet.",
        "Chưa có công việc. Bấm “Thêm công việc” để bắt đầu.": "No tasks yet. Click “Add task” to start.",
        "Không có công việc phù hợp.": "No matching tasks.",
        "Đã thêm công việc": "Task added",
        "Đã lưu thay đổi": "Changes saved",
        "Đã xóa công việc": "Task deleted",
        "Không có thay đổi nào.": "No changes.",
        "Vui lòng nhập tên công việc.": "Please enter a task name.",
        "Vui lòng chọn sự kiện.": "Please choose an event.",
        "VD: Thiết kế banner khai mạc": "e.g. Design opening banner",
        "Yêu cầu, ghi chú ngắn…": "Requirements, short notes…",
        "Lên sóng mới nhất": "Latest on air",
        "Sắp xếp": "Sort",
        "Chỉ trưởng nhóm mới có quyền thực hiện thao tác này.": "Only a team leader can do this.",
        "Chỉ trưởng nhóm mới thêm hoặc sửa được công việc.": "Only a team leader can add or edit tasks.",
        "Chỉ trưởng nhóm mới cập nhật được trạng thái.": "Only a team leader can update status.",
        "Danh sách công việc": "Task list",
        "Danh sách công việc | AECPT": "Task list | AECPT",
        "Công việc đang triển khai.": "Tasks in progress.",
        "Công việc nhóm sắp đến hạn": "Team tasks due soon",
        "Công việc chưa hoàn thành có deadline trong hôm nay và 3 ngày tới.": "Incomplete tasks due today or within the next 3 days.",
        "Chưa có công việc sắp đến hạn.": "No tasks are due soon.",
        "Chưa có công việc nhóm sắp đến hạn.": "No team tasks are due soon.",
        "Bộ lọc": "Filters",
        "Tổng quan ban Multimedia · Tất cả nhóm": "Multimedia team overview · All groups",
        "Tất cả nhóm": "All groups",
        "Danh sách công việc sẽ hiển thị tại đây khi có dữ liệu.": "Tasks will appear here when data is available.",
        "LỊCH SỬ TRÒ CHUYỆN": "CHAT HISTORY",
        "Không thể tải thanh điều hướng.": "Unable to load the navigation menu.",
        "Trang web này làm được gì?": "What can this website do?",
        "Cập nhật công việc sự kiện": "Update event tasks",
        "Hướng dẫn dùng Timeline và quản lý công việc": "Guide to using the timeline and managing tasks",
        "Tôi cần hỗ trợ khác": "I need other help",
        "Hôm nay mình có những công việc nào cần hoàn thành?": "What tasks do I need to complete today?",
        "Cho mình biết những deadline sắp tới.": "Tell me about upcoming deadlines.",
        "Tôi muốn tạo timeline kế hoạch cho một sự kiện mới.": "I want to create a timeline for a new event.",
        "Bạn có chắc muốn xóa": "Are you sure you want to remove",
        "khỏi workspace?": "from the workspace?",
        "Chào mừng bạn quay lại với ACE — AI Companion for Events.": "Welcome back to ACE — AI Companion for Events.",
        "Chưa có thông báo.": "No notifications yet.",
        "Khẩn cấp": "Urgent",
        "Mức độ:": "Priority:",
        "Mở công việc": "Open task",
        "Mở hướng dẫn sử dụng": "Open user guide",
        "Hướng dẫn sử dụng": "User guide",
        "Đóng hướng dẫn": "Close guide",
        "Đang tải hướng dẫn…": "Loading guides…",
        "Liên kết Google Docs không hợp lệ.": "The Google Docs link is invalid.",
        "File assets/tutorial_member cần chứa link Google Docs hợp lệ.": "The assets/tutorial_member file must contain a valid Google Docs link.",
        "File assets/tutorial_leader cần chứa link Google Docs hợp lệ.": "The assets/tutorial_leader file must contain a valid Google Docs link.",
        "Link trong assets/tutorial_member không đúng định dạng Google Docs.": "The link in assets/tutorial_member is not in the expected Google Docs format.",
        "Link trong assets/tutorial_leader không đúng định dạng Google Docs.": "The link in assets/tutorial_leader is not in the expected Google Docs format.",
        "Không thể mở tài liệu hướng dẫn.": "Unable to open the guide.",
        "Kiểm tra link Google Docs trong file assets/tutorial_member hoặc tutorial_leader.": "Check the Google Docs link in the assets/tutorial_member or tutorial_leader file.",
        "Kiểm tra link Google Docs trong file assets/tutorial_member.": "Check the Google Docs link in the assets/tutorial_member file.",
        "Kiểm tra link Google Docs trong file assets/tutorial_leader.": "Check the Google Docs link in the assets/tutorial_leader file.",
        "Không xác định được vai trò để mở hướng dẫn.": "Unable to determine which role-specific guide to open.",
        "Đánh dấu đã đọc": "Mark all as read",
        "Thu nhỏ": "Minimize",
        "Bắt đầu lại": "Start over",
        "Gợi ý câu hỏi": "Suggested questions",
        "Nhắn tin cho ACE": "Message ACE",
        "Nhắn tin cho ACE...": "Message ACE...",
        "Không thể tải thông báo. Hãy thử tải lại trang.": "Unable to load notifications. Please try reloading the page.",
        "Không thể tải thông báo mới. Hãy thử lại.": "Unable to load new notifications. Please try again.",
        "Lịch sử trò chuyện": "Chat history",
        "ACE chưa kết nối AI nên tin nhắn chưa được gửi hoặc lưu.": "ACE is not connected to AI, so your message was not sent or saved.",
        "ACE chưa được kết nối dịch vụ trò chuyện.": "ACE is not connected to a chat service.",
        "Không tải được dịch vụ trò chuyện của ACE.": "Unable to load ACE's chat service.",
        "ACE đang gửi yêu cầu...": "ACE is sending your request...",
        "Dịch vụ trò chuyện không trả về nội dung hợp lệ.": "The chat service returned an invalid response.",
        "Không tìm thấy công việc trong lịch sử sự kiện.": "Task not found in event history.",
        "Chưa phân loại": "Uncategorized",
        "Chưa có hạn chót": "No deadline",
        "Chưa phân công": "Unassigned",
        "Chưa gán vai trò": "No role assigned",
        "Không tải được vai trò": "Could not load role",
        "Không hoạt động": "Inactive",
        "Đang hoạt động": "Active",
        "Đang chờ": "Pending",
        "Chưa đăng": "Not published",
        "Chưa rõ trạng thái": "Unknown status",
        "Không có ghi chú mô tả sự kiện.": "No event description is available.",
        "Đã lưu thành công!": "Saved successfully!",
        "Đang lưu…": "Saving…",
        "Đang cập nhật…": "Updating…",
        "Thử lưu lại": "Try saving again",
        "Lưu link": "Save link",
        "Link này đã được lưu cho công việc.": "This link has been saved for the task.",
        "Đã lưu link vào tệp đính kèm của công việc.": "The link has been saved to the task attachments.",
        "Đã xóa link bài làm.": "Submission link deleted.",
        "Link bài làm": "Submission link",
        "Tổng quan": "Overview",
        "Sắp đến hạn": "Due soon",
        "Ưu tiên cao": "High priority",
        "Bình thường": "Normal",
        "Thấp": "Low",
        "Cao": "High",
        "Trung bình": "Medium",
        "Đang tải dữ liệu công việc...": "Loading task data...",
        "Không thể tải dữ liệu lịch sử:": "Unable to load event history:",
        "Rút gọn": "Collapse",
        "Thêm thông tin và tài liệu.": "Add details and documents for the new event.",
        "Ngày bắt đầu, nhập dd/mm/yyyy hoặc chọn trên lịch": "Start date, enter dd/mm/yyyy or choose from the calendar",
        "Chọn ngày bắt đầu": "Choose a start date",
        "Ngày kết thúc, nhập dd/mm/yyyy hoặc chọn trên lịch": "End date, enter dd/mm/yyyy or choose from the calendar",
        "Chọn ngày kết thúc": "Choose an end date",
        "Chưa chọn tệp": "No file selected",
        "PDF, Word, TXT, MD · tối đa 20 MB": "PDF, Word, TXT, or MD · up to 20 MB",
        "Nhóm 7Wonders": "7Wonders Team",
        "Quản lý thành viên.": "Manage members.",
        "Tạo tài khoản cho thành viên mới.": "Create an account for a member to sign in to your workspace.",
        "Đây là xác nhận cuối cùng để xóa": "This is the final confirmation to remove",
        "sau khi xóa. Tài khoản và lịch sử công việc vẫn được giữ lại.": "after removal. The account and task history will be retained.",
        "Xóa thành viên": "Remove member",
        "Xóa": "Delete",
        "Không thể khôi phục": "This cannot be undone",
        "Lọc công việc trễ hạn": "Filter overdue tasks",
        "Công việc sắp đến hạn": "Tasks due soon",
        "Công việc chưa hoàn thành có deadline trong": "Incomplete tasks due within",
        "ngày tới (tính cả hôm nay).": "days, including today.",
        "Lọc công việc sắp đến hạn trong bao nhiêu ngày": "Filter tasks due within how many days",
        "ngày tới": "days",
        "Lọc lịch công việc": "Filter task calendar",
        "7 ngày tới": "Next 7 days",
        "30 ngày tới": "Next 30 days",
        "90 ngày tới": "Next 90 days",
        "Tùy chọn ngày": "Custom date range",
        "Từ ngày": "From date",
        "Đến ngày": "To date",
        "Sự kiện đang diễn ra": "Current event",
        "Điều hướng lịch": "Calendar navigation",
        "Nhắc task đã chọn": "Remind about selected tasks",
        "Trưởng nhóm cập nhật được mọi phân công.": "Team leaders update the status for all assignments on a task.",
        "Trang riêng để kiểm tra Gemini độc lập với trợ lý trong ứng dụng.": "A standalone page for testing Gemini separately from the in-app assistant.",
        "Yêu cầu được gửi trực tiếp từ trình duyệt tới Gemini.": "Requests are sent directly from your browser to Gemini.",
        "Đang kiểm tra Gemini...": "Checking Gemini...",
        "Cấu hình Gemini API key": "Gemini API key settings",
        "Lưu key": "Save key",
        "Key chỉ lưu trong tab hiện tại. Không đưa key vào mã nguồn hoặc chia sẻ trang test có key của bạn.": "The key is stored only in this tab. Do not put it in source code or share this test page with your key.",
        "Phản hồi Gemini sẽ xuất hiện ở đây.": "Gemini's response will appear here.",
        "Ví dụ: Chào ACE, hãy giới thiệu ngắn gọn về mình.": "Example: Hi ACE, briefly introduce yourself.",
        "Trang này gọi Gemini trực tiếp từ trình duyệt; Supabase Edge Function không được sử dụng.": "This page calls Gemini directly from the browser; it does not use a Supabase Edge Function.",
        "Nhập Gemini API key trước khi lưu.": "Enter a Gemini API key before saving.",
        "Chưa có Gemini API key. Hãy mở trang kiểm thử Gemini để nhập key.": "No Gemini API key is set. Open the Gemini test page to enter one.",
        "Gemini trả về phản hồi không hợp lệ.": "Gemini returned an invalid response.",
        "Gemini trả về dữ liệu không hợp lệ.": "Gemini returned invalid data.",
        "Gemini không trả về nội dung phản hồi.": "Gemini did not return a response.",
        "Không tải được Gemini API client.": "Unable to load the Gemini API client.",
        "Đã có key · Sẵn sàng kiểm thử": "API key set · Ready to test",
        "Nhập Gemini API key để bắt đầu.": "Enter a Gemini API key to get started.",
        "Đã lưu key trong tab hiện tại.": "Key saved in this tab.",
        "Không thể lưu API key.": "Unable to save the API key.",
        "Đã xóa key khỏi tab hiện tại.": "Key removed from this tab.",
        "Không thể xóa API key.": "Unable to remove the API key.",
        "Đang gửi yêu cầu đến Gemini...": "Sending request to Gemini...",
        "Không thể tải thông tin người dùng:": "Unable to load user information:",
        "Không thể tải lịch sử trò chuyện:": "Unable to load chat history:",
        "Không thể mở cuộc trò chuyện:": "Unable to open the conversation:",
        "Không thể tải vai trò sau khi đăng nhập:": "Unable to load the role after sign-in:",
        "Đăng nhập thành công nhưng không thể xác định vai trò tài khoản. Vui lòng thử lại.": "Signed in, but the account role could not be determined. Please try again.",
        "Không thể tải danh sách thành viên:": "Unable to load the member list:",
        "Không thể tải danh sách thành viên.": "Unable to load the member list.",
        "Không thể tải chi tiết thành viên:": "Unable to load member details:",
        "Không thể tải lời mời workspace:": "Unable to load workspace invitations:",
        "Không thể tải lời mời. Vui lòng kiểm tra quyền truy cập Supabase.": "Unable to load invitations. Check Supabase access permissions.",
        "Không thể cập nhật lời mời workspace:": "Unable to update the workspace invitation:",
        "Không thể cập nhật lời mời. Vui lòng kiểm tra quyền truy cập Supabase.": "Unable to update the invitation. Check Supabase access permissions.",
        "Chưa có lịch rảnh.": "No availability set.",
        "Mỗi ô tương ứng 1 giờ. Chọn liên tiếp để tạo thành một khoảng giờ rảnh.": "Each cell represents one hour. Select consecutive cells to create an available time slot.",
        "Bạn chỉ có thể cập nhật thời gian rảnh của chính mình.": "You can only update your own availability.",
        "Mỗi khung giờ cần có giờ kết thúc sau giờ bắt đầu.": "Each time slot must end after it starts.",
        "Không tìm thấy thành viên cần xóa.": "Could not find the member to remove.",
        "Chỉ trưởng nhóm mới có thể xóa thành viên khác khỏi workspace.": "Only team leaders can remove other members from the workspace.",
        "Bạn không thể tự xóa mình khỏi workspace.": "You cannot remove yourself from the workspace.",
        "Đang xóa…": "Removing…",
        "Không thể xóa thành viên khỏi workspace:": "Unable to remove the member from the workspace:",
        "Supabase client chưa hỗ trợ gọi Edge Function.": "The Supabase client does not support calling Edge Functions.",
        "Edge Function không trả về thông tin liên kết thành viên hợp lệ.": "The Edge Function did not return valid member-link information.",
        "Chỉ trưởng nhóm trong workspace mới có thể thêm thành viên.": "Only workspace team leaders can add members.",
        "Vui lòng nhập họ tên, email hợp lệ, vai trò và mật khẩu từ 8 đến 128 ký tự.": "Enter a full name, a valid email, a role, and a password between 8 and 128 characters.",
        "Bạn không thể gửi lời mời cho chính mình.": "You cannot invite yourself.",
        "Đã tạo tài khoản và thêm vào workspace. Thành viên cần xác nhận email trước khi đăng nhập.": "Account created and added to the workspace. The member must confirm their email before signing in.",
        "Đã tạo tài khoản và thêm thành viên vào workspace.": "Account created and member added to the workspace.",
        "Không thể tạo tài khoản. Vui lòng thử lại.": "Unable to create the account. Please try again.",
        "Bạn chỉ có thể cập nhật thông tin của chính mình.": "You can only update your own information.",
        "Không có dữ liệu được cập nhật. Kiểm tra quyền cập nhật thành viên (RLS).": "No data was updated. Check the member update permissions (RLS).",
        "Không có hồ sơ thành viên nào được cập nhật. Kiểm tra quyền RLS.": "No member profile was updated. Check the RLS permissions.",
        "Không thể xóa vai trò menu đã lưu:": "Unable to remove the saved menu role:",
        "Không thể làm mới thông báo:": "Unable to refresh notifications:",
        "Một số thông báo vẫn chưa được đánh dấu. Kiểm tra quyền RLS.": "Some notifications could not be marked as read. Check the RLS permissions.",
        "Không thể cập nhật trạng thái thông báo:": "Unable to update notification status:",
        "Không thể lưu trạng thái đã đọc. Kiểm tra quyền UPDATE của RLS.": "Unable to save the read status. Check the RLS UPDATE permissions.",
        "Thông báo chưa được đánh dấu đã đọc. Kiểm tra quyền RLS.": "The notification was not marked as read. Check the RLS permissions.",
        "Không thể mở thông báo:": "Unable to open the notification:",
        "Không tìm thấy kết nối Supabase.": "Supabase connection not found.",
        "Bạn vừa được giao công việc": "You have been assigned a task",
        "Deadline sắp đến": "Deadline approaching",
        "Tài khoản chưa được liên kết với thành viên.": "The account is not linked to a team member.",
        "Không thể tải thông báo:": "Unable to load notifications:",
        "Không xác định được tài khoản đang đăng nhập.": "Unable to identify the signed-in account.",
        "Xóa cuộc trò chuyện": "Delete conversation",
        "Cuộc trò chuyện": "Conversation",
        "Không thể xóa cuộc trò chuyện:": "Unable to delete the conversation:",
        "Hiện lịch sử trò chuyện": "Show chat history",
        "Ẩn lịch sử trò chuyện": "Hide chat history",
        "Bạn có chắc chắn muốn xóa toàn bộ lịch sử chat trên trang chủ không?": "Are you sure you want to delete all chat history on the home page?",
        "Không thể xóa lịch sử chat trang chủ:": "Unable to delete home page chat history:",
        "Đang dừng phản hồi...": "Stopping the response...",
        "Không thể gửi tin nhắn đến ACE:": "Unable to send a message to ACE:",
        "Dữ liệu lịch sử ACE không đúng định dạng.": "ACE history data has an invalid format.",
        "Không thể tải lịch sử trò chuyện trên thiết bị này.": "Unable to load chat history on this device.",
        "Không thể tải trạng thái widget ACE:": "Unable to load ACE widget state:",
        "Không thể tải lịch sử ACE cũ:": "Unable to load older ACE history:",
        "Không thể lưu lịch sử trò chuyện trên thiết bị này.": "Unable to save chat history on this device.",
        "Không thể tải thông tin thành viên:": "Unable to load member information:",
        "Không tìm thấy workspace được liên kết với tài khoản.": "No workspace linked to this account was found.",
        "Không tìm thấy workspace của lời mời đã chấp nhận.": "Could not find the workspace for the accepted invitation.",
        "Database chưa trả về workspace cá nhân vừa tạo.": "The database did not return the newly created personal workspace.",
        "Không thể tải tutorial:": "Unable to load the tutorial:",
        "Không thể tải dịch vụ trò chuyện ACE:": "Unable to load the ACE chat service:",
        "Không thể tải workspace cá nhân:": "Unable to load the personal workspace:",
        "Không thể khởi tạo sidebar:": "Unable to initialize the sidebar:",
        "Vòng phụ thuộc:": "Dependency cycle:",
        "Chưa có ứng viên phù hợp": "No suitable candidates found",
        "Cần có ít nhất 1 công việc (task) để bắt đầu tạo timeline.": "At least one task is required to create a timeline.",
        "Không tìm thấy kết nối Supabase. Vui lòng kiểm tra lại cấu hình.": "Supabase connection not found. Please check the configuration.",
        "Vui lòng đăng nhập để lưu sự kiện.": "Please sign in to save the event.",
        "Lập kế hoạch tự động bởi AI Assistant": "Automatically planned by the AI assistant",
        "Tháng 1": "January",
        "Tháng 2": "February",
        "Tháng 3": "March",
        "Tháng 4": "April",
        "Tháng 5": "May",
        "Tháng 6": "June",
        "Tháng 7": "July",
        "Tháng 8": "August",
        "Tháng 9": "September",
        "Tháng 10": "October",
        "Tháng 11": "November",
        "Tháng 12": "December",
        "thành viên": "member",
        "trưởng nhóm": "team leader",
        "Lucide chưa được tải!": "Lucide has not loaded!",
        "Nhập Google Gemini API Key để tùy chỉnh:\n": "Enter your Google Gemini API key to customize:\n",
        "(Để trống sẽ dùng API Key mặc định)": "(Leave blank to use the default API key)",
        "Chưa có deadline": "No deadline",
        "Chưa có ngày on-air": "No on-air date",
        "Đã hoàn thành / Đã đăng": "Completed / Published",
        "Đã xong": "Done",
        "Đang làm": "In progress",
        "ACE provider cần có hàm sendMessage.": "The ACE provider must implement sendMessage.",
        "Không thể lưu vai trò menu:": "Unable to save the menu role:",
        "Đăng nhập thất bại:": "Sign-in failed:",
        "Đăng ký thất bại:": "Sign-up failed:",
        "Không thể gửi email đặt lại mật khẩu:": "Unable to send the password reset email:",
        "Cần đăng nhập để tải lời mời workspace.": "Sign in to load workspace invitations.",
        "Chưa khởi tạo chức năng tải workspace cá nhân.": "The personal workspace loader has not been initialized.",
        "Lời mời không còn ở trạng thái chờ phản hồi.": "This invitation is no longer pending.",
        "Lời mời đã được xử lý hoặc bạn không có quyền cập nhật.": "The invitation has already been processed, or you do not have permission to update it.",
        "link bài làm": "submission link",
        "Không thể cập nhật mật khẩu:": "Unable to update the password:",
        "Chưa đọc": "Unread",
        "Không thể đọc trạng thái popup thông báo:": "Unable to read the notification popup state:",
        "Không thể lưu trạng thái popup thông báo:": "Unable to save the notification popup state:",
        "Không thể đọc trạng thái lịch sử trò chuyện:": "Unable to read the chat history state:",
        "Không thể lưu trạng thái lịch sử trò chuyện:": "Unable to save the chat history state:",
        "Không thể xác định tài khoản để tải lịch sử trò chuyện.": "Unable to identify the account for loading chat history.",
        "Không thể xác định tài khoản để lưu lịch sử trò chuyện.": "Unable to identify the account for saving chat history.",
        "Không thể xác định tài khoản để tải lịch sử trò chuyện ACE.": "Unable to identify the account for loading ACE chat history.",
        "Không thể xác định tài khoản để lưu lịch sử trò chuyện ACE.": "Unable to identify the account for saving ACE chat history.",
        "Không thể xác định tài khoản để xóa lịch sử.": "Unable to identify the account for deleting history.",
        "Không thể tải lịch sử trò chuyện từ Supabase:": "Unable to load chat history from Supabase:",
        "Không thể xóa cuộc trò chuyện ACE:": "Unable to delete the ACE conversation:",
        "Không thể lưu lịch sử trò chuyện ACE:": "Unable to save ACE chat history:",
        "Không thể đồng bộ lịch sử trò chuyện ACE:": "Unable to sync ACE chat history:",
        "Không thể tải lịch sử trò chuyện ACE:": "Unable to load ACE chat history:",
        "Không thể cập nhật lịch sử ACE trên thiết bị:": "Unable to update ACE history on this device:",
        "Không thể nhập lịch sử ACE vào trạng thái widget:": "Unable to import ACE history into the widget state:",
        "Không thể đọc vai trò menu đã lưu:": "Unable to read the saved menu role:",
        "Không thể tải giao diện đã lưu:": "Unable to load the saved appearance:",
        "Không thể đọc giao diện đã lưu:": "Unable to read the saved appearance:",
        "Không thể lưu giao diện:": "Unable to save the appearance:",
        "Không thể lưu thời gian rảnh:": "Unable to save availability:",
        "Không thể tạo tài khoản thành viên:": "Unable to create the member account:",
        "Không thể cập nhật thành viên:": "Unable to update the member:",
        "Không thể xác định cuộc trò chuyện cần xóa.": "Unable to identify the conversation to delete.",
        "Bạn có chắc chắn muốn xóa toàn bộ lịch sử trò chuyện với ACE không?": "Are you sure you want to delete all ACE chat history?",
        "Không thể xóa lịch sử trò chuyện ACE:": "Unable to delete ACE chat history:",
        "Không thể xác định tài khoản để tải workspace.": "Unable to identify the account for loading the workspace.",
        "Không thể tải dữ liệu của sự kiện đang diễn ra từ cơ sở dữ liệu.": "Unable to load the current event data from the database.",
        "Chưa có API Key. Vui lòng kiểm tra lại cấu hình.": "No API key is configured. Please check the settings.",
        "Không nhận được phản hồi từ AI.": "No response was received from the AI.",
        "API Key không hợp lệ": "Invalid API key",
        "Không thể kết nối đến Gemini Flash API. Tất cả model hiện đang bận.": "Unable to connect to the Gemini Flash API. All models are currently busy.",
        "Không thể lưu bảng events (có thể do quyền RLS):": "Unable to save the events table (possibly due to RLS permissions):",
        "Không thể lưu tasks vào Supabase:": "Unable to save tasks to Supabase:",
        "Không thể lưu phân công vào Supabase:": "Unable to save assignments to Supabase:",
        "Vòng phụ thuộc: ": "Dependency cycle: "
    };

    const keyedTranslations = {
        "tasks.filters.button": { vi: "Bộ lọc", en: "Filters" },
        "tasks.filters.responsibleGroup": { vi: "Nhóm phụ trách", en: "Responsible group" },
        "tasks.filters.allGroups": { vi: "Tất cả nhóm", en: "All groups" }
    };

    const textSources = new WeakMap();
    const attributeSources = new WeakMap();
    const textRenderedValues = new WeakMap();
    const attributeRenderedValues = new WeakMap();
    let language = localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "vi";
    let mutationObserver = null;

    function normalize(value) {
        return value.replace(/\s+/g, " ").trim();
    }

    function translate(value) {
        const key = normalize(value);
        if (language === "vi") return value;
        if (translations[key]) return translations[key];

        let match = key.match(/^(\d+) sự kiện$/);
        if (match) return `${match[1]} events`;
        match = key.match(/^(\d+) ngày$/);
        if (match) return `${match[1]} days`;
        match = key.match(/^(\d+) công việc$/);
        if (match) return `${match[1]} ${Number(match[1]) === 1 ? "task" : "tasks"}`;
        match = key.match(/^Bạn có (\d+) thông báo chưa đọc$/);
        if (match) return `You have ${match[1]} unread ${Number(match[1]) === 1 ? "notification" : "notifications"}`;
        match = key.match(/^Còn (\d+) ngày$/);
        if (match) return `${match[1]} ${Number(match[1]) === 1 ? "day left" : "days left"}`;
        match = key.match(/^\+(\d+) công việc$/);
        if (match) return `+${match[1]} ${Number(match[1]) === 1 ? "task" : "tasks"}`;
        match = key.match(/^(\d+) deadline trong (tháng|tuần|ngày)$/);
        if (match) return `${match[1]} ${Number(match[1]) === 1 ? "deadline" : "deadlines"} this ${match[2] === "tháng" ? "month" : match[2] === "tuần" ? "week" : "day"}`;
        match = key.match(/^(\d+) deadline trong ngày đã chọn$/);
        if (match) return `${match[1]} ${Number(match[1]) === 1 ? "deadline" : "deadlines"} on the selected day`;
        match = key.match(/^Năm (\d+)$/);
        if (match) return match[1];
        match = key.match(/^Có (\d+) công việc đến hạn trong (\d+) ngày tới \(tính cả hôm nay\)\.$/);
        if (match) return `${match[1]} tasks are due within the next ${match[2]} days, including today.`;
        match = key.match(/^Đã hoàn thành (\d+)\/(\d+) công việc\.$/);
        if (match) return `Completed ${match[1]} of ${match[2]} tasks.`;
        match = key.match(/^Hiển thị (\d+)[–-](\d+) trong (\d+) công việc$/);
        if (match) return `Showing ${match[1]}–${match[2]} of ${match[3]} tasks`;
        match = key.match(/^Hiển thị (\d+)[–-](\d+) \/ (\d+) công việc$/);
        if (match) return `Showing ${match[1]}–${match[2]} / ${match[3]} tasks`;
        match = key.match(/^Có (\d+) công việc phù hợp$/);
        if (match) return `${match[1]} matching tasks`;
        match = key.match(/^Đã gửi (\d+) thông báo nhắc task đến thành viên được giao\.$/);
        if (match) return `Sent ${match[1]} task reminders to assigned members.`;
        match = key.match(/^Không thể gửi nhắc task:\s*(.*)$/);
        if (match) return `Unable to send task reminders: ${match[1]}`;
        match = key.match(/^Tất cả (\d+) phân công$/);
        if (match) return `All ${match[1]} assignments`;
        match = key.match(/^Thành viên nhóm (.+)$/);
        if (match) return `Group members: ${match[1]}`;
        match = key.match(/^Hạn (.+)$/);
        if (match) return `Due ${match[1]}`;
        match = key.match(/^(.+) có các khung giờ bị chồng lấn\.$/);
        if (match) return `${translations[match[1]] || match[1]} has overlapping availability slots.`;
        match = key.match(/^Không thể xóa vai trò "(.+)"\. Kiểm tra quyền member_roles \(RLS\)\.$/);
        if (match) return `Unable to remove the "${match[1]}" role. Check member_roles (RLS) permissions.`;
        match = key.match(/^Không thể đồng bộ vai trò "(.+)" thành "(.+)"\. Kiểm tra quyền member_roles \(RLS\)\.$/);
        if (match) return `Unable to sync the "${match[1]}" role as "${match[2]}". Check member_roles (RLS) permissions.`;
        match = key.match(/^Thông báo, (\d+) chưa đọc$/);
        if (match) return `Notifications, ${match[1]} unread`;
        match = key.match(/^Workspace của (.+)$/);
        if (match) return `${match[1]}'s workspace`;
        match = key.match(/^(.+) đã quá hạn \((.+)\)\.$/);
        if (match) return `${match[1]} is overdue (${match[2]}).`;
        match = key.match(/^(.+) sắp đến hạn \((.+)\)\.$/);
        if (match) return `${match[1]} is due soon (${match[2]}).`;
        match = key.match(/^Không tải được trạng thái ACE:\s*(.*)$/);
        if (match) return `Unable to load ACE status: ${match[1]}`;
        match = key.match(/^Không đặt lại được trạng thái ACE:\s*(.*)$/);
        if (match) return `Unable to reset ACE status: ${match[1]}`;
        match = key.match(/^Không thể tải sidebar: HTTP (\d+)$/);
        if (match) return `Unable to load sidebar: HTTP ${match[1]}`;
        match = key.match(/^Không thể tải dữ liệu:\s*(.*)$/);
        if (match) return `Unable to load data: ${match[1]}`;
        match = key.match(/^Lỗi:\s*(.*)$/);
        if (match) return `Error: ${match[1]}`;
        match = key.match(/^📊 KẾ HOẠCH & TIMELINE:\s*(.*)$/);
        if (match) return `📊 PLAN & TIMELINE: ${match[1]}`;
        match = key.match(/^✅ Số công việc đã lưu:\s*(.*)$/);
        if (match) return `✅ Tasks saved: ${match[1]}`;
        match = key.match(/^Đã chuyển sang sự kiện:\s*(.+)$/);
        if (match) return `Switched to event: ${match[1]}`;
        match = key.match(/^Đã tạo sự kiện (.+)\. Hãy cho AI biết thời gian và các công việc cần thực hiện để lập timeline\.$/);
        if (match) return `Event ${match[1]} has been created. Tell the AI the schedule and tasks to build a timeline.`;
        match = key.match(/^Không thể cập nhật:\s*(.*)$/);
        if (match) return `Unable to update: ${match[1]}`;
        match = key.match(/^Trễ hạn · (\d+) ngày$/);
        if (match) return `${match[1]} days overdue`;
        match = key.match(/^(Thứ [2-7]|Chủ nhật), ngày (.+)$/);
        if (match) return `${translations[match[1]]}, ${match[2]}`;
        match = key.match(/^Dữ liệu được cập nhật:\s*(.+)$/);
        if (match) return `Data updated: ${match[1]}`;
        match = key.match(/^(\d+) đã hoàn thành · (\d+) đang xử lý · (\d+) chưa bắt đầu · (\d+) đã hủy$/);
        if (match) return `${match[1]} completed · ${match[2]} in progress · ${match[3]} not started · ${match[4]} cancelled`;
        match = key.match(/^(\d+) thành viên$/);
        if (match) return `${match[1]} ${Number(match[1]) === 1 ? "member" : "members"}`;
        match = key.match(/^Hiển thị (\d+) trong (\d+) thành viên$/);
        if (match) return `Showing ${match[1]} of ${match[2]} members`;
        match = key.match(/^Hiển thị (\d+)\/(\d+) công việc$/);
        if (match) return `Showing ${match[1]}/${match[2]} tasks`;
        match = key.match(/^Dư (\d+)h$/);
        if (match) return `${match[1]}h slack`;
        match = key.match(/^\(Dự phòng:\s*(.+)\)$/);
        if (match) return `(Backup: ${match[1]})`;
        match = key.match(/^Trạng thái:\s*(.+)$/);
        if (match) return `Status: ${translations[match[1]] || match[1]}`;
        match = key.match(/^Mức độ:\s*(.+)$/);
        if (match) return `Priority: ${translations[match[1]] || match[1]}`;
        match = key.match(/^Mã công việc:\s*(.+)$/);
        if (match) return `Task ID: ${match[1]}`;
        match = key.match(/^Công việc thuộc sự kiện\s*(.*)$/);
        if (match) return `Tasks for event ${match[1]}`.trim();
        match = key.match(/^Tổng thời lượng tối thiểu:\s*(.+) giờ$/);
        if (match) return `Minimum total duration: ${match[1]} hours`;
        match = key.match(/^Người phụ trách:\s*(.+)$/);
        if (match) return `Assignee: ${match[1]}`;
        match = key.match(/^Tên tài khoản đã đổi nhưng không đồng bộ được hồ sơ thành viên:\s*(.*)$/);
        if (match) return `The account name changed, but the member profile could not be updated: ${match[1]}`;
        match = key.match(/^Không lưu được:\s*(.*)$/);
        if (match) return `Unable to save: ${match[1]}`;
        match = key.match(/^Không đổi được mật khẩu:\s*(.*)$/);
        if (match) return `Unable to change password: ${match[1]}`;
        match = key.match(/^Đăng xuất chưa thành công:\s*(.*)$/);
        if (match) return `Unable to sign out: ${match[1]}`;
        match = key.match(/^Không lưu được thời gian rảnh:\s*(.*)$/);
        if (match) return `Unable to save availability: ${match[1]}`;
        match = key.match(/^Không thể xóa thành viên khỏi workspace:\s*(.*)$/);
        if (match) return `Unable to remove member from the workspace: ${match[1]}`;
        match = key.match(/^Không thể cập nhật thông tin:\s*(.*)$/);
        if (match) return `Unable to update information: ${match[1]}`;
        match = key.match(/^(.+) đã được xóa khỏi workspace\.$/);
        if (match) return `${match[1]} was removed from the workspace.`;
        match = key.match(/^Xác nhận hoàn tất sự kiện "(.+)"\?$/);
        if (match) return `Confirm completing the event "${match[1]}"?`;
        match = key.match(/^Đã chọn tệp: (.+)\. Tính năng gửi kèm tệp cho Gemini Flash sẽ được tích hợp trong bản cập nhật tới\.$/);
        if (match) return `Selected file: ${match[1]}. Attaching files to Gemini Flash will be available in a future update.`;
        match = key.match(/^Không thể xác minh liên kết khôi phục:\s*(.*)$/);
        if (match) return `Unable to verify recovery link: ${match[1]}`;
        match = key.match(/^Không cập nhật được mật khẩu:\s*(.*)$/);
        if (match) return `Unable to update password: ${match[1]}`;
        match = key.match(/^Không thể tải dữ liệu lịch sử:\s*(.*)$/);
        if (match) return `Unable to load event history: ${match[1]}`;
        match = key.match(/^Không thể tải file (tutorial_member|tutorial_leader): HTTP (\d+)$/);
        if (match) return `Unable to load ${match[1]} tutorial file: HTTP ${match[2]}`;
        match = key.match(/^(.+?:)\s*(.+)$/);
        if (match && translations[match[1]]) {
            return `${translations[match[1]]} ${match[2]}`;
        }
        match = key.match(/^Không thể tạo sự kiện:\s*(.*)$/);
        if (match) return `Unable to create event: ${match[1]}`;
        match = key.match(/^Không thể hoàn tất sự kiện:\s*(.*)$/);
        if (match) return `Unable to complete event: ${match[1]}`;
        match = key.match(/^Không thể cập nhật trạng thái:\s*(.*)$/);
        if (match) return `Unable to update status: ${match[1]}`;
        match = key.match(/^Đã lưu vào sự kiện (.+) với (\d+) công việc\.$/);
        if (match) return `Saved to event ${match[1]} with ${match[2]} ${Number(match[2]) === 1 ? "task" : "tasks"}.`;
        match = key.match(/^Xóa link "(.+)"\?$/);
        if (match) return `Delete link "${match[1]}"?`;
        match = key.match(/^Mỗi ngày lúc (.+), nhắc công việc đến hạn trong (.+)\.$/);
        if (match) return `Every day at ${match[1]}, remind me about tasks due within the next ${match[2]}.`;
        return value;
    }

    function translateKey(key, fallback = key) {
        const entry = keyedTranslations[key];
        return entry?.[language] || entry?.vi || fallback;
    }

    function translateKeyedElement(element) {
        const key = element.getAttribute("data-i18n");
        if (!key || !keyedTranslations[key]) return;

        const translated = translateKey(key);
        const attribute = element.getAttribute("data-i18n-attr");
        if (attribute) {
            if (["placeholder", "title", "aria-label", "alt"].includes(attribute) &&
                element.getAttribute(attribute) !== translated) {
                element.setAttribute(attribute, translated);
            }
            return;
        }
        if (element.textContent !== translated) {
            element.textContent = translated;
        }
    }

    function translateKeyedTree(root) {
        if (!(root instanceof Element)) return;
        if (root.matches("[data-i18n]")) translateKeyedElement(root);
        root.querySelectorAll("[data-i18n]").forEach(translateKeyedElement);
    }

    function translateTextNode(node) {
        if (node.parentElement?.closest("[data-i18n]")) return;
        const currentValue = node.nodeValue;
        if (!textSources.has(node) || textRenderedValues.get(node) !== currentValue) {
            textSources.set(node, currentValue);
        }
        const source = textSources.get(node);
        const leading = source.match(/^\s*/)?.[0] || "";
        const trailing = source.match(/\s*$/)?.[0] || "";
        const content = source.trim();
        if (!content) return;
        const roleElement = node.parentElement?.closest("#userRole, #notificationAccountRole");
        const translated = language === "en" && content === "Thành viên" && roleElement
            ? "Member"
            : translate(content);
        const nextValue = `${leading}${translated}${trailing}`;
        textRenderedValues.set(node, nextValue);
        if (node.nodeValue !== nextValue) node.nodeValue = nextValue;
    }

    function translateElementAttributes(element) {
        ["placeholder", "title", "aria-label", "alt", "data-prompt"].forEach(attribute => {
            let sources = attributeSources.get(element);
            if (!sources) {
                sources = {};
                attributeSources.set(element, sources);
            }
            let renderedValues = attributeRenderedValues.get(element);
            if (!renderedValues) {
                renderedValues = {};
                attributeRenderedValues.set(element, renderedValues);
            }
            if (!element.hasAttribute(attribute)) {
                delete sources[attribute];
                delete renderedValues[attribute];
                return;
            }
            const currentValue = element.getAttribute(attribute);
            if (!(attribute in sources) || renderedValues[attribute] !== currentValue) {
                sources[attribute] = currentValue;
            }
            const source = sources[attribute];
            const translated = translate(source);
            renderedValues[attribute] = translated;
            if (currentValue !== translated) {
                element.setAttribute(attribute, translated);
            }
        });
    }

    function translateTree(root, includeLegacy = true) {
        if (!(root instanceof Element) || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(root.tagName)) return;
        if (includeLegacy) {
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            let node;
            while ((node = walker.nextNode())) {
                if (!/^(SCRIPT|STYLE|NOSCRIPT)$/.test(node.parentElement?.tagName || "")) {
                    translateTextNode(node);
                }
            }

            translateElementAttributes(root);
            root.querySelectorAll("*").forEach(translateElementAttributes);
        }
        translateKeyedTree(root);
    }

    function updateMutationObserver() {
        if (!document.documentElement) return;
        if (language !== "en") {
            mutationObserver?.disconnect();
            return;
        }

        if (!mutationObserver) {
            mutationObserver = new MutationObserver(records => {
                records.forEach(record => {
                    if (record.type === "characterData") {
                        const keyedElement = record.target.parentElement?.closest("[data-i18n]");
                        if (keyedElement) translateKeyedElement(keyedElement);
                        else translateTextNode(record.target);
                        return;
                    }
                    if (record.type === "attributes") {
                        if (record.target.hasAttribute("data-i18n")) {
                            translateKeyedElement(record.target);
                        }
                        translateElementAttributes(record.target);
                        return;
                    }
                    record.addedNodes.forEach(node => {
                        if (node.nodeType === Node.TEXT_NODE) {
                            const keyedElement = node.parentElement?.closest("[data-i18n]");
                            if (keyedElement) translateKeyedElement(keyedElement);
                            else translateTextNode(node);
                        } else if (node.nodeType === Node.ELEMENT_NODE) {
                            translateTree(node);
                        }
                    });
                });
            });
        }

        mutationObserver.observe(document.documentElement, {
            childList: true,
            characterData: true,
            subtree: true,
            attributes: true,
            attributeFilter: [
                "placeholder", "title", "aria-label", "alt", "data-prompt",
                "data-i18n", "data-i18n-attr"
            ]
        });
    }

    function applyLanguage(nextLanguage) {
        const previousLanguage = language;
        language = nextLanguage === "en" ? "en" : "vi";
        localStorage.setItem(STORAGE_KEY, language);
        document.documentElement.lang = language;

        const includeLegacy = language === "en" || previousLanguage === "en";
        if (document.head) translateTree(document.head, includeLegacy);
        if (document.body) translateTree(document.body, includeLegacy);
        updateMutationObserver();

        const select = document.getElementById("settingsLanguage");
        if (select) select.value = language;
        window.dispatchEvent(new CustomEvent("app-language-changed", {
            detail: { language, locale: language === "en" ? "en-US" : "vi-VN" }
        }));
    }

    window.AppI18n = {
        get language() {
            return language;
        },
        get locale() {
            return language === "en" ? "en-US" : "vi-VN";
        },
        setLanguage: applyLanguage,
        translate,
        t: translateKey,
        translateTree
    };

    function bindLanguageSelect() {
        const languageSelect = document.getElementById("settingsLanguage");
        if (!languageSelect || languageSelect.dataset.languageBound) return;
        languageSelect.dataset.languageBound = "true";
        languageSelect.value = language;
        languageSelect.addEventListener("change", () => applyLanguage(languageSelect.value));
    }

    applyLanguage(language);
    document.addEventListener("DOMContentLoaded", () => {
        bindLanguageSelect();
        applyLanguage(language);
    });

    window.addEventListener("storage", event => {
        if (event.key === STORAGE_KEY) applyLanguage(event.newValue);
    });
})();
