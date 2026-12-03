import { Component, OnInit, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { NoteService } from '../note.service';
import { Router } from '@angular/router';

@Component({
    selector: 'app-home',
    templateUrl: './home.component.html',
    styleUrls: ['./home.component.css'],
    standalone: false
})


export class HomeComponent implements OnInit {
  @ViewChild('inputName') inputEl: ElementRef;

  title = 'Note.';
  cacheNotes = [];
  slugError = '';
  constructor(private noteService: NoteService, private router: Router) { }

  ngOnInit() {
    this.cacheNotes = this.noteService.getNoteCache().notes;
  }
  ngAfterViewInit() {
    setTimeout(() => this.inputEl.nativeElement.focus());
  }
  onEnter(val: string) {
    if (!/^[A-Za-z0-9._~-]{1,191}$/.test(val)) {
      this.slugError = 'Use 1-191 letters, numbers, hyphens, underscores, dots, or tildes.';
      return;
    }

    this.slugError = '';
    this.router.navigate(["/" + val.toLowerCase()]);
  }
}
