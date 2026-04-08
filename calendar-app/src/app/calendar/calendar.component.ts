import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Task {
  id: string;
  time: string;
  name: string;
}

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './calendar.component.html',
  styleUrls: ['./calendar.component.scss']
})
export class CalendarComponent implements OnInit, OnDestroy {

  currentDate = new Date();
  currentTime = new Date(); // ⏰ relógio

  currentYear = this.currentDate.getFullYear();
  currentMonth = this.currentDate.getMonth();

  private timer: any;

  days: (Date | null)[] = [];
  completedDays: string[] = [];

  streak: number = 0;

  selectedDay: Date | null = null;

  tasksByDay: { [key: string]: string[] } = {};
  routinesByDay: { [key: string]: Task[] } = {};

  copiedRoutine: Task[] = [];

  weekDays = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

  defaultRoutine: Task[] = [
    { id: '1', time: '06:00', name: 'Acordar' },
    { id: '2', time: '07:00', name: 'Treino' }
  ];

  ngOnInit() {
    this.loadCompleted();
    this.loadTasks();
    this.loadRoutines();
    this.generateCalendar();
    this.calculateStreak();
    this.startClock(); // 🔥 relógio
  }

  ngOnDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  // ⏰ RELÓGIO
  startClock() {
    this.timer = setInterval(() => {
      const now = new Date();

      this.currentTime = now;

      if (this.currentDate.toDateString() !== now.toDateString()) {
        this.onNewDay(now);
      }

    }, 1000);
  }

  onNewDay(now: Date) {
    this.currentDate = now;
    this.currentYear = now.getFullYear();
    this.currentMonth = now.getMonth();

    this.generateCalendar();
    this.selectedDay = new Date(now);
    this.calculateStreak();
  }

  get monthName() {
    return this.currentDate.toLocaleString('pt-BR', { month: 'long' });
  }

  generateCalendar() {
    this.days = [];

    const firstDay = new Date(this.currentYear, this.currentMonth, 1);
    const startDay = (firstDay.getDay() + 6) % 7;

    for (let i = 0; i < startDay; i++) {
      this.days.push(null);
    }

    const date = new Date(this.currentYear, this.currentMonth, 1);

    while (date.getMonth() === this.currentMonth) {
      this.days.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
  }

  formatDate(day: Date): string {
    const d = new Date(day);
    d.setHours(0, 0, 0, 0);
    return d.toISOString().split('T')[0];
  }

  selectDay(day: Date) {
    if (!day) return;
    this.selectedDay = day;
  }

  isSelected(day: Date): boolean {
    if (!day || !this.selectedDay) return false;
    return this.formatDate(day) === this.formatDate(this.selectedDay);
  }

  getDayKey(): string {
    if (!this.selectedDay) return '';
    return this.formatDate(this.selectedDay);
  }

  // 🔥 ROTINA
  getRoutine(): Task[] {
    const key = this.getDayKey();
    if (!key) return [];

    if (!this.routinesByDay[key]) {
      this.routinesByDay[key] = JSON.parse(JSON.stringify(this.defaultRoutine));
      this.saveRoutines();
    }

    return this.routinesByDay[key];
  }

  addTask() {
    const key = this.getDayKey();
    if (!key) return;

    const newTask: Task = {
      id: Date.now().toString(), // ID único
      time: '',
      name: ''
    };

    if (!this.routinesByDay[key]) {
      this.routinesByDay[key] = [];
    }

    this.routinesByDay[key].push(newTask);
    this.saveRoutines();
  }

  removeTask(index: number) {
    const key = this.getDayKey();
    if (!key) return;

    this.routinesByDay[key].splice(index, 1);
    this.saveRoutines();
  }

  copyRoutine() {
    this.copiedRoutine = JSON.parse(JSON.stringify(this.getRoutine()));
  }

  pasteRoutine() {
    const key = this.getDayKey();
    if (!key || this.copiedRoutine.length === 0) return;

    this.routinesByDay[key] = JSON.parse(JSON.stringify(this.copiedRoutine));
    this.saveRoutines();
  }

  toggleTask(task: Task) {
    const key = this.getDayKey();
    if (!key) return;

    if (!this.tasksByDay[key]) {
      this.tasksByDay[key] = [];
    }

    const index = this.tasksByDay[key].indexOf(task.id);

    if (index > -1) {
      this.tasksByDay[key].splice(index, 1);
    } else {
      this.tasksByDay[key].push(task.id);
    }

    localStorage.setItem('tasks', JSON.stringify(this.tasksByDay));
    this.updateCompletedDays();
  }

  isTaskDone(task: Task): boolean {
    const key = this.getDayKey();
    if (!key) return false;

    return this.tasksByDay[key]?.includes(task.id);
  }

  updateCompletedDays() {
    const key = this.getDayKey();
    if (!key) return;

    const tasksDone = this.tasksByDay[key] || [];
    const routine = this.getRoutine();

    const allDone =
      routine.length > 0 &&
      routine.every(t => tasksDone.includes(t.id));

    if (allDone) {
      if (!this.completedDays.includes(key)) {
        this.completedDays.push(key);
      }
    } else {
      this.completedDays = this.completedDays.filter(d => d !== key);
    }

    localStorage.setItem('calendar', JSON.stringify(this.completedDays));
    this.calculateStreak();
  }

  isCompleted(day: Date): boolean {
    if (!day) return false;
    return this.completedDays.includes(this.formatDate(day));
  }

  loadCompleted() {
    const data = localStorage.getItem('calendar');
    if (data) this.completedDays = JSON.parse(data);
  }

  loadTasks() {
    const data = localStorage.getItem('tasks');
    if (data) this.tasksByDay = JSON.parse(data);
  }

  saveRoutines() {
    localStorage.setItem('routines', JSON.stringify(this.routinesByDay));
  }

  loadRoutines() {
    const data = localStorage.getItem('routines');
    if (data) this.routinesByDay = JSON.parse(data);
  }

  calculateStreak() {
    const sorted = this.completedDays
      .map(d => new Date(d))
      .sort((a, b) => b.getTime() - a.getTime());

    let streak = 0;
    let today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < sorted.length; i++) {
      const diff = Math.floor(
        (today.getTime() - sorted[i].getTime()) / (1000 * 60 * 60 * 24)
      );

      if (diff === i) {
        streak++;
      } else {
        break;
      }
    }

    this.streak = streak;
  }

  nextMonth() {
    this.currentMonth++;
    this.currentDate = new Date(this.currentYear, this.currentMonth);
    this.currentYear = this.currentDate.getFullYear();
    this.currentMonth = this.currentDate.getMonth();
    this.generateCalendar();
  }

  prevMonth() {
    this.currentMonth--;
    this.currentDate = new Date(this.currentYear, this.currentMonth);
    this.currentYear = this.currentDate.getFullYear();
    this.currentMonth = this.currentDate.getMonth();
    this.generateCalendar();
  }
}