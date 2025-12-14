import { ChangeDetectionStrategy, ChangeDetectorRef, Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { RoomService } from '../services/room.service';

@Component({
  selector: 'app-add-questions',
  imports: [ReactiveFormsModule],
  templateUrl: './add-questions.component.html',
  styleUrls: ['./add-questions.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddQuestionsComponent {

  form: FormGroup;
  selectedFile: File | null = null;
  fileError: string | null = null;
  uploading = false;
  message: string | null = null;
  error: string | null = null;

  constructor(
    private fb: FormBuilder,
    private cd: ChangeDetectorRef,
    private roomService:RoomService
  ) {
    this.form = this.fb.group({
      category: ['', [Validators.required, Validators.minLength(2)]],
    });
  }

  onFileSelected(event: Event) {
    this.fileError = null;
    this.selectedFile = null;
    this.message = null;
    this.error = null;

    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) {
      this.fileError = 'No file selected.';
      this.cd.markForCheck();
      return;
    }

    const file = input.files[0];
    // Basic validation for .xlsx MIME or extension
    const allowedExt = /\.xlsx$/i;
    if (!allowedExt.test(file.name)) {
      this.fileError = 'Only .xlsx files are allowed.';
      this.cd.markForCheck();
      return;
    }

    this.selectedFile = file;
    this.cd.markForCheck();
  }

  onUpload() {
    this.message = null;
    this.error = null;
    this.fileError = null;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error = 'Please fill required fields.';
      this.cd.markForCheck();
      return;
    }
    if (!this.selectedFile) {
      this.fileError = 'Please select an .xlsx file to upload.';
      this.cd.markForCheck();
      return;
    }

    const categoryValue = this.form.value.category;
    const formData = new FormData();
    formData.append('category', categoryValue);
    formData.append('file', this.selectedFile, this.selectedFile.name);

    this.uploading = true;
    this.cd.markForCheck();

    this.roomService.uploadQuestions(formData).subscribe({
      next: (resp) => {
        this.uploading = false;
        // Expect server returns HTTP 200 and JSON with success + data
        if (resp.status >= 200 && resp.status < 300) {
          this.message = 'File uploaded successfully.';
          // Optionally parse resp.body and show imported count:
          if (resp.body && resp.body.data && resp.body.data.imported != null) {
            this.message = `Imported: ${resp.body.data.imported}`;
          }
          // reset file and form if desired:
          this.selectedFile = null;
          this.form.reset();
        } else {
          this.error = `Upload finished with status: ${resp.status}`;
        }
        this.cd.markForCheck();
      },
      error: (err: HttpErrorResponse) => {
        this.uploading = false;
        this.error = err?.error?.message || `Upload failed: ${err.message}`;
        this.cd.markForCheck();
      }
    });
  }
}
