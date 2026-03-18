import { Schema, model } from 'mongoose';
import { REFRESH_TOKEN_TTL } from '#config';

const refreshTokenSchema = new Schema(
  {
    token: { type: String },
    userId: { type: Schema.ObjectId, ref: "User", required: true  }
  },
  {
    timestamps: { createdAt: true, updatedAt: false, expireAfterSeconds: REFRESH_TOKEN_TTL}
  }
);

const RefreshToken = model('RefreshToken', refreshTokenSchema);

export default RefreshToken;
