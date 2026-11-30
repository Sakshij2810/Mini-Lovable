export type Priority = 'Low' | 'Medium' | 'High';
export type Status = 'Todo' | 'InProgress' | 'Done';
export type Category = string;
export interface Task {
  id: string;
  title: string;
  dueDate?: string; // ISO
  priority: Priority;
  category: Category;
  status: Status;
}
