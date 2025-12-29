import twilio from "twilio";

interface TwilioCredentials {
  accountSid: string;
  authToken: string;
}

export class TwilioService {
  private client: ReturnType<typeof twilio>;
  private credentials: TwilioCredentials;

  constructor(credentials: TwilioCredentials) {
    this.credentials = credentials;
    this.client = twilio(credentials.accountSid, credentials.authToken);
  }

  /**
   * Send an SMS message
   */
  async sendSMS(from: string, to: string, body: string) {
    try {
      const message = await this.client.messages.create({
        from,
        to,
        body,
      });

      return {
        success: true,
        messageId: message.sid,
        status: message.status,
        createdAt: message.dateCreated,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error("Twilio SMS send failed:", errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  /**
   * Get available phone numbers in a country
   */
  async getAvailablePhoneNumbers(
    countryCode: string = "US",
    searchQuery?: {
      areaCode?: string;
      contains?: string;
      distance?: number;
      inPostalCode?: string;
      nearNumber?: string;
    },
  ) {
    try {
      const available = await this.client
        .availablePhoneNumbers(countryCode)
        .local.list({
          ...searchQuery,
          limit: 20,
        });

      return {
        success: true,
        numbers: available.map((num: any) => ({
          phoneNumber: num.phone_number,
          friendlyName: num.friendly_name,
          lata: num.lata,
          rateCenter: num.rate_center,
          latitude: num.latitude,
          longitude: num.longitude,
          isoCountry: num.iso_country,
          capabilities: {
            voice: num.capabilities?.voice || false,
            sms: num.capabilities?.sms || false,
            mms: num.capabilities?.mms || false,
          },
        })),
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error("Twilio get available numbers failed:", errorMessage);
      return {
        success: false,
        error: errorMessage,
        numbers: [],
      };
    }
  }

  /**
   * Purchase/Provision a phone number
   */
  async purchasePhoneNumber(phoneNumber: string) {
    try {
      const incomingPhoneNumber = await this.client.incomingPhoneNumbers.create(
        {
          phoneNumber,
        },
      );

      return {
        success: true,
        phoneNumber: incomingPhoneNumber.phone_number,
        sid: incomingPhoneNumber.sid,
        friendlyName: incomingPhoneNumber.friendly_name,
        status: "active",
        capabilities: {
          voice: incomingPhoneNumber.capabilities?.voice || false,
          sms: incomingPhoneNumber.capabilities?.sms || false,
          mms: incomingPhoneNumber.capabilities?.mms || false,
        },
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error("Twilio purchase phone number failed:", errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  /**
   * Get all owned/provisioned phone numbers
   */
  async getOwnedPhoneNumbers() {
    try {
      const incomingPhoneNumbers = await this.client.incomingPhoneNumbers.list({
        limit: 100,
      });

      return {
        success: true,
        numbers: incomingPhoneNumbers.map((num: any) => ({
          phoneNumber: num.phone_number,
          sid: num.sid,
          friendlyName: num.friendly_name,
          status: num.status,
          dateCreated: num.date_created,
          dateUpdated: num.date_updated,
          capabilities: {
            voice: num.capabilities?.voice || false,
            sms: num.capabilities?.sms || false,
            mms: num.capabilities?.mms || false,
          },
        })),
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error("Twilio get owned phone numbers failed:", errorMessage);
      return {
        success: false,
        error: errorMessage,
        numbers: [],
      };
    }
  }

  /**
   * Release/Delete a phone number
   */
  async releasePhoneNumber(phoneSid: string) {
    try {
      await this.client.incomingPhoneNumbers(phoneSid).remove();

      return {
        success: true,
        message: "Phone number released successfully",
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error("Twilio release phone number failed:", errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  /**
   * Get message history
   */
  async getMessages(limit: number = 20) {
    try {
      const messages = await this.client.messages.list({ limit });

      return {
        success: true,
        messages: messages.map((msg: any) => ({
          sid: msg.sid,
          from: msg.from,
          to: msg.to,
          body: msg.body,
          status: msg.status,
          direction: msg.direction,
          dateSent: msg.date_sent,
          dateCreated: msg.date_created,
          price: msg.price,
          priceUnit: msg.price_unit,
        })),
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error("Twilio get messages failed:", errorMessage);
      return {
        success: false,
        error: errorMessage,
        messages: [],
      };
    }
  }

  /**
   * Test Twilio connection by checking account balance
   */
  async testConnection() {
    try {
      const account = await this.client.api
        .accounts(this.credentials.accountSid)
        .fetch();

      return {
        success: true,
        account: {
          sid: account.sid,
          friendlyName: account.friendly_name,
          status: account.status,
          type: account.type,
        },
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error("Twilio connection test failed:", errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    }
  }
}

/**
 * Factory function to create a Twilio service instance
 */
export function createTwilioService(
  accountSid: string,
  authToken: string,
): TwilioService {
  return new TwilioService({ accountSid, authToken });
}
