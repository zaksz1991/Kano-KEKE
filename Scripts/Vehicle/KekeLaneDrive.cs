using UnityEngine;

/// <summary>
/// Dual carriageway helpers: Nigeria-style keep RIGHT (+X).
/// Call from KekeController or use as soft assist.
/// Lanes: same-dir ~3.2 / 5.4, oncoming ~-3.2 / -5.4.
/// </summary>
public static class KekeLaneDrive
{
    public const float LaneInner = 3.2f;
    public const float LaneOuter = 5.4f;
    public const float OncomingInner = -3.2f;
    public const float OncomingOuter = -5.4f;
    public const float MedianHalf = 1.2f;

    public static bool IsWrongWay(float x, float speed)
    {
        return speed > 4f && x < -MedianHalf;
    }

    public static float NearestSameDirLane(float x)
    {
        return Mathf.Abs(x - LaneInner) < Mathf.Abs(x - LaneOuter) ? LaneInner : LaneOuter;
    }

    /// <summary>Soft pull toward nearest correct lane when not steering hard.</summary>
    public static float AssistLateral(float x, float steerInput, float speed, float dt)
    {
        if (Mathf.Abs(steerInput) > 0.2f || speed < 1f) return 0f;
        if (x < 0f)
        {
            // nudge toward right carriageway
            return (LaneInner - x) * 0.35f * dt;
        }
        float target = NearestSameDirLane(x);
        return (target - x) * 0.2f * dt;
    }
}
