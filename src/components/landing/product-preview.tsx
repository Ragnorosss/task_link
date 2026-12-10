import {
  LayoutGrid,
  Folder,
  ListTodo,
  Users,
  ChevronDown,
  Plus,
  MoreHorizontal,
  Circle,
  CircleCheck,
  CircleDashed,
  CalendarDays,
} from "lucide-react";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

const navigation = [
  { icon: LayoutGrid, label: "Overview" },
  { icon: Folder, label: "Projects" },
  { icon: ListTodo, label: "My tasks" },
  { icon: Users, label: "Members" },
];

const columns = [
  {
    title: "To do",
    icon: Circle,
    color: "text-muted-foreground",
    tasks: [
      {
        id: "TL-12",
        title: "Prepare project brief",
        priority: "Medium",
        initials: "AK",
      },
      {
        id: "TL-14",
        title: "Research user needs",
        priority: "High",
        initials: "MS",
      },
    ],
  },
  {
    title: "In progress",
    icon: CircleDashed,
    color: "text-primary",
    tasks: [
      {
        id: "TL-08",
        title: "Design system",
        priority: "High",
        initials: "JD",
      },
      {
        id: "TL-10",
        title: "Homepage layout",
        priority: "Medium",
        initials: "MS",
      },
    ],
  },
  {
    title: "Done",
    icon: CircleCheck,
    color: "text-success",
    tasks: [
      {
        id: "TL-01",
        title: "Project initialization",
        priority: "Low",
        initials: "JD",
      },
      {
        id: "TL-03",
        title: "Authentication setup",
        priority: "High",
        initials: "AK",
      },
    ],
  },
];

export function ProductPreview() {
  return (
    <figure>
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="flex items-center gap-2 border-b px-5 py-3.5">
          <span className="size-2.5 rounded-full bg-brand" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />

          <span className="ml-4 font-mono text-xs text-muted-foreground">
            TaskLink / Product preview
          </span>
        </div>

        <div className="flex min-h-[420px]">
          <aside className="hidden w-56 shrink-0 border-r bg-sidebar p-4 lg:block">
            <div className="flex items-center justify-between rounded-md border bg-card p-3">
              <div>
                <p className="text-sm font-semibold">Studio workspace</p>
                <p className="mt-1 text-xs text-muted-foreground">Example team</p>
              </div>

              <ChevronDown className="size-4 text-muted-foreground" />
            </div>

            <div className="mt-8 space-y-1">
              {navigation.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm ${
                    label === "Projects" ? "bg-sidebar-accent font-medium" : "text-muted-foreground"
                  }`}
                >
                  <Icon className="size-4" />
                  {label}
                </div>
              ))}
            </div>

            <div className="mt-10">
              <p className="px-3 text-xs font-medium text-muted-foreground uppercase">Projects</p>

              <div className="mt-3 space-y-3 px-3 text-sm">
                Website redesign
                <p className="text-muted-foreground">Mobile application</p>
              </div>
            </div>
          </aside>

          <div className="min-w-0 flex-1 p-4 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Projects / Design</p>

                <h2 className="mt-2 text-2xl font-bold tracking-tight">Website redesign</h2>
              </div>

              <span className="hidden items-center gap-2 rounded-md bg-primary px-3 py-2 text-xs text-primary-foreground sm:flex">
                <Plus className="size-4" />
                New task
              </span>
            </div>

            <div className="mt-7 flex gap-6 border-b text-sm">
              <span className="border-b-2 border-primary pb-3 font-medium text-primary">Board</span>
              <span className="text-muted-foreground">List</span>
              <span className="text-muted-foreground">Activity</span>
            </div>

            <Stagger
              stagger={0.15}
              delay={0.15}
              className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3"
            >
              {columns.map(({ title, icon: Icon, color, tasks }) => (
                <StaggerItem key={title} className="rounded-lg bg-muted/60 p-3">
                  <div className="mb-4 flex items-center gap-2">
                    <Icon className={`size-4 ${color}`} />

                    <span className="text-sm font-medium">{title}</span>

                    <span className="ml-auto font-mono text-xs text-muted-foreground">
                      {tasks.length}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {tasks.map((task) => (
                      <div
                        key={task.id}
                        className="rounded-md border bg-card p-3 transition-[border-color,box-shadow] duration-300 hover:border-primary/30 hover:shadow-md motion-safe:transition-all motion-safe:hover:-translate-y-0.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {task.id}
                          </span>

                          <MoreHorizontal className="size-4 text-muted-foreground" />
                        </div>

                        <p className="mt-3 text-sm leading-5 font-medium">{task.title}</p>

                        <div className="mt-4 flex items-center justify-between gap-2">
                          <span className="rounded-sm bg-accent px-2 py-1 text-[10px] font-medium text-accent-foreground">
                            {task.priority}
                          </span>

                          <span className="flex size-6 items-center justify-center rounded-full bg-secondary text-[9px] font-semibold">
                            {task.initials}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
                    <Plus className="size-3" />
                    Add task
                  </div>
                </StaggerItem>
              ))}
            </Stagger>

            <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
              <CalendarDays className="size-4" />
              Example project
            </div>
          </div>
        </div>
      </div>

      <figcaption className="mt-4 text-center text-xs text-muted-foreground">
        A preview of the TaskLink workspace experience.
      </figcaption>
    </figure>
  );
}
