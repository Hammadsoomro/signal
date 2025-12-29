import { Request, Response } from "express";
import mongoose from "mongoose";
import UserSettings from "../models/UserSettings";
import User from "../models/User";
import { createTwilioService } from "../lib/twilio";

/**
 * Connect Twilio account - save credentials
 */
export async function connectTwilio(req: Request, res: Response) {
  try {
    const userId = (req as any).userId;
    const { accountSid, authToken } = req.body;

    // Validate required fields
    if (!accountSid || !authToken) {
      return res.status(400).json({
        success: false,
        error: "Account SID and Auth Token are required",
      });
    }

    // Test the Twilio credentials before saving
    const twilioService = createTwilioService(accountSid, authToken);
    const testResult = await twilioService.testConnection();

    if (!testResult.success) {
      return res.status(401).json({
        success: false,
        error: "Invalid Twilio credentials: " + testResult.error,
      });
    }

    // Find or create user settings
    let userSettings = await UserSettings.findOne({ userId });

    if (!userSettings) {
      userSettings = new UserSettings({
        userId,
        notifications: {
          emailNotifications: true,
          smsNotifications: false,
          webhookNotifications: false,
          marketingEmails: true,
        },
        preferences: {
          timezone: "America/New_York",
          dateFormat: "MM/DD/YYYY",
          currency: "USD",
          language: "en",
          theme: "light",
          autoArchiveConversations: false,
          conversationRetentionDays: 90,
        },
        security: {
          twoFactorEnabled: false,
          sessionTimeout: 480,
          allowedIPs: [],
          loginNotifications: true,
        },
        billing: {
          autoRecharge: false,
          rechargeThreshold: 10.0,
          rechargeAmount: 25.0,
        },
        apiSettings: {
          webhookEvents: [],
        },
      });
    }

    // Save Twilio credentials
    userSettings.twilioCredentials = {
      accountSid,
      authToken,
      isConnected: true,
      connectedAt: new Date(),
    };

    await userSettings.save();

    return res.json({
      success: true,
      message: "Twilio account connected successfully",
      data: {
        accountSid: userSettings.twilioCredentials.accountSid,
        isConnected: userSettings.twilioCredentials.isConnected,
        connectedAt: userSettings.twilioCredentials.connectedAt,
      },
    });
  } catch (error) {
    console.error("Connect Twilio error:", error);
    return res.status(500).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to connect Twilio",
    });
  }
}

/**
 * Disconnect Twilio account
 */
export async function disconnectTwilio(req: Request, res: Response) {
  try {
    const userId = (req as any).userId;

    const userSettings = await UserSettings.findOne({ userId });

    if (!userSettings) {
      return res.status(404).json({
        success: false,
        error: "User settings not found",
      });
    }

    if (!userSettings.twilioCredentials?.isConnected) {
      return res.status(400).json({
        success: false,
        error: "Twilio is not connected",
      });
    }

    // Clear Twilio credentials
    userSettings.twilioCredentials = {
      accountSid: "",
      authToken: "",
      isConnected: false,
    };

    await userSettings.save();

    return res.json({
      success: true,
      message: "Twilio account disconnected successfully",
    });
  } catch (error) {
    console.error("Disconnect Twilio error:", error);
    return res.status(500).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to disconnect Twilio",
    });
  }
}

/**
 * Get Twilio connection status
 */
export async function getTwilioStatus(req: Request, res: Response) {
  try {
    const userId = (req as any).userId;

    const userSettings = await UserSettings.findOne({ userId });

    if (!userSettings?.twilioCredentials?.isConnected) {
      return res.json({
        success: true,
        isConnected: false,
        data: null,
      });
    }

    return res.json({
      success: true,
      isConnected: true,
      data: {
        accountSid: userSettings.twilioCredentials.accountSid,
        connectedAt: userSettings.twilioCredentials.connectedAt,
      },
    });
  } catch (error) {
    console.error("Get Twilio status error:", error);
    return res.status(500).json({
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to get Twilio status",
    });
  }
}

/**
 * Test Twilio connection
 */
export async function testTwilioConnection(req: Request, res: Response) {
  try {
    const userId = (req as any).userId;

    const userSettings = await UserSettings.findOne({ userId });

    if (!userSettings?.twilioCredentials?.isConnected) {
      return res.status(400).json({
        success: false,
        error: "Twilio is not connected",
      });
    }

    const { accountSid, authToken } = userSettings.twilioCredentials;

    const twilioService = createTwilioService(accountSid, authToken);
    const testResult = await twilioService.testConnection();

    if (!testResult.success) {
      return res.status(400).json({
        success: false,
        error: "Connection test failed: " + testResult.error,
      });
    }

    return res.json({
      success: true,
      message: "Twilio connection is working",
      account: testResult.account,
    });
  } catch (error) {
    console.error("Test Twilio connection error:", error);
    return res.status(500).json({
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to test Twilio connection",
    });
  }
}
