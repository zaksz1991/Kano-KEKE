using UnityEngine;

[RequireComponent(typeof(Collider))]
public class FuelStation : MonoBehaviour
{
    public float refuelAmount = 100f;
    public int cost = 1500;
    public float maxSpeedToPump = 3f;

    void Reset()
    {
        GetComponent<Collider>().isTrigger = true;
    }

    void OnTriggerStay(Collider other)
    {
        var keke = other.GetComponentInParent<KekeController>();
        if (!keke || keke.CurrentSpeed > maxSpeedToPump) return;

        var fuel = other.GetComponentInParent<FuelSystem>();
        var shift = other.GetComponentInParent<ShiftPassengerHold>();
        if (!fuel || fuel.fuel >= 99f) return;

        if (shift != null && shift.cash < cost)
        {
            // still allow small top-up message once via toast on fuel system
            return;
        }
        if (shift != null)
        {
            shift.cash -= cost;
            shift.OnCashChanged?.Invoke(shift.cash);
        }
        fuel.Refuel(refuelAmount);
    }
}
