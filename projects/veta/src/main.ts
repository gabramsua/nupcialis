import { bootstrapApplication } from '@angular/platform-browser';

import { VetaApp } from './app/app';
import { appConfig } from './app/app.config';

bootstrapApplication(VetaApp, appConfig).catch((err) => console.error(err));
