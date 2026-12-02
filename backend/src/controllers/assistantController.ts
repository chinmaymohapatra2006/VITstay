import { NextFunction, Response } from 'express';
import {
  createAssistantConversation,
  deleteAssistantConversation,
  getAssistantConversation,
  sendAssistantChatMessage,
} from '../services/assistantService.js';
import { AuthenticatedRequest } from '../types/index.js';
import { UnauthorizedError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';

export function chat(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const { message, conversationId } = req.body ?? {};
    const result = sendAssistantChatMessage(req.user, message, conversationId);
    sendSuccess(
      res,
      {
        conversationId: result.conversationId,
        detectedIntent: result.assistantMessage.intent,
        userMessage: result.userMessage,
        message: result.assistantMessage,
        suggestedFollowUps: result.assistantMessage.suggestedFollowUps ?? [],
        actions: result.assistantMessage.actions ?? [],
      },
      'Assistant response generated'
    );
  } catch (err) {
    next(err);
  }
}

export function createConversation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const conversation = createAssistantConversation(req.user);
    sendSuccess(res, { conversation }, 'Conversation created', 201);
  } catch (err) {
    next(err);
  }
}

export function getConversation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const conversation = getAssistantConversation(req.user, String(req.params.id));
    sendSuccess(res, { conversation }, 'Conversation retrieved');
  } catch (err) {
    next(err);
  }
}

export function deleteConversation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    deleteAssistantConversation(req.user, String(req.params.id));
    sendSuccess(res, { deleted: true }, 'Conversation cleared');
  } catch (err) {
    next(err);
  }
}
