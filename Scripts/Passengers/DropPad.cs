using UnityEngine;

/// <summary>
/// Gold drop pad: slow down near pad to drop matching destination passenger.
/// </summary>
[RequireComponent(typeof(Collider))]
public class DropPad : MonoBehaviour
{
    public string destination = "Kurmi Market";
    public float dropMaxSpeed = 5f;

    void Reset()
    {
        var c = GetComponent<Collider>();
        c.isTrigger = true;
    }

    void OnTriggerStay(Collider other)
    {
        var keke = other.GetComponentInParent<KekeController>();
        if (!keke) return;
        if (keke.CurrentSpeed > dropMaxSpeed) return;

        var shift = other.GetComponentInParent<ShiftPassengerHold>();
        if (!shift) shift = FindFirstObjectByType<ShiftPassengerHold>();
        if (!shift) return;

        shift.TryDrop(destination);
    }
}
