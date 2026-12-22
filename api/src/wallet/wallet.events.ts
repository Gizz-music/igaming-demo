import { Injectable, Logger } from '@nestjs/common';
import { OnOutboxMessage } from '@nestjs/outbox';
import type { WalletEventPayload } from './wallet.types';

@Injectable()
export class WalletEvents {
  private readonly logger = new Logger(WalletEvents.name);

  @OnOutboxMessage('wallet.granted', { consumer: 'wallet-log' })
  onGranted(payload: WalletEventPayload) {
    this.logger.log(
      `wallet.granted wallet=${payload.walletId} amount=${payload.amount}`,
    );
  }

  @OnOutboxMessage('wallet.topped_up', { consumer: 'wallet-log' })
  onToppedUp(payload: WalletEventPayload) {
    this.logger.log(
      `wallet.topped_up wallet=${payload.walletId} amount=${payload.amount}`,
    );
  }
}
