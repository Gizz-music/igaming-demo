import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getInfo() {
    return {
      name: 'igaming-demo',
      status: 'ok',
    };
  }
}
