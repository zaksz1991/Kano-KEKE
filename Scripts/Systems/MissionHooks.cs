using UnityEngine;

/// <summary>
/// Connects passenger drops and optional crash events to ShiftMissions.
/// </summary>
public class MissionHooks : MonoBehaviour
{
    public ShiftPassengerHold shift;
    public ShiftMissions missions;

    void OnEnable()
    {
        if (!shift) shift = FindFirstObjectByType<ShiftPassengerHold>();
        if (!missions) missions = FindFirstObjectByType<ShiftMissions>();
        if (shift != null)
            shift.OnToast += OnShiftToast;
    }

    void OnDisable()
    {
        if (shift != null)
            shift.OnToast -= OnShiftToast;
    }

    // Board/drop toast pattern: "Drop Name · +₦fare"
    void OnShiftToast(string msg)
    {
        if (missions == null || string.IsNullOrEmpty(msg)) return;
        if (!msg.StartsWith("Drop ")) return;
        int naira = 0;
        int idx = msg.LastIndexOf('₦');
        if (idx >= 0)
            int.TryParse(msg.Substring(idx + 1).Trim(), out naira);
        missions.ReportDrop(naira > 0 ? naira : 300);
    }

    /// <summary>Call from your collision script when a serious crash happens.</summary>
    public void NotifyCrash()
    {
        missions?.ReportCrash();
    }
}
