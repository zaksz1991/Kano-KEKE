using UnityEngine;

/// <summary>
/// Slow near workshop to repair keke condition for a fee.
/// </summary>
[RequireComponent(typeof(Collider))]
public class WorkshopStation : MonoBehaviour
{
    public int cost = 2000;
    public float maxSpeed = 3f;

    void Reset()
    {
        GetComponent<Collider>().isTrigger = true;
    }

    void OnTriggerStay(Collider other)
    {
        var keke = other.GetComponentInParent<KekeController>();
        if (!keke || keke.CurrentSpeed > maxSpeed) return;

        var cond = other.GetComponentInParent<KekeCondition>();
        var shift = other.GetComponentInParent<ShiftPassengerHold>();
        if (!cond) return;
        if (cond.bodyHealth >= 99f && cond.engineHealth >= 99f) return;

        if (shift != null)
        {
            if (shift.cash < cost) return;
            shift.cash -= cost;
            shift.OnCashChanged?.Invoke(shift.cash);
        }
        cond.RepairFull();
    }
}
