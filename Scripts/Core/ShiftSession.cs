using UnityEngine;

/// <summary>
/// Hooks hold + fuel to save on pause/quit. Put on Player or GameSystems object.
/// </summary>
public class ShiftSession : MonoBehaviour
{
    public ShiftPassengerHold shift;
    public FuelSystem fuel;

    void Start()
    {
        if (!shift) shift = FindFirstObjectByType<ShiftPassengerHold>();
        if (shift) shift.cash = SaveService.LoadCash(shift.cash);
    }

    void OnApplicationPause(bool pause)
    {
        if (pause) Persist();
    }

    void OnApplicationQuit() => Persist();

    public void Persist()
    {
        if (shift) SaveService.SaveCash(shift.cash);
    }

    public void EndShiftAndSave()
    {
        Persist();
        Debug.Log("[Shift] Saved cash " + (shift ? shift.cash : 0));
    }
}
